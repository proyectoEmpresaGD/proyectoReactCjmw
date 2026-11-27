import { postgresOptions } from '../../config/postgres.js';
/**
 * ProductModel
 * ------------
 * Capa de acceso a datos para la tabla `productos` y búsquedas auxiliares.
 * Incluye utilidades para exclusiones de nombres/marcas y adjunta imágenes
 * cuando procede.
 */

import pg from 'pg';
import dotenv from 'dotenv';
import { ImagenModel } from './imagenes.js';
import {
  hiddenCollections,
  normalizeCollectionName
} from '../../config/catalogVisibility.js';

dotenv.config();

const pool = new pg.Pool(postgresOptions());

const publicProductFields = `
  codprodu, desprodu, nombre, codfamil, codsubfamil, codmarca, codtipo, codcatprodu,
  tipo, estilo, uso, coleccion, tonalidad, colorprincipal, colorfondo, composicion,
  martindale, mantenimiento, gramaje, ancho, repminhor, repminver, normativa,
  direcciontela, paisorigen, especificaciones, urlimagen, imagepreview
`.trim().split(/,\s*/);
const catalogColumns = publicProductFields.join(', ');
const aliasedCatalogColumns = publicProductFields.map((field) => `p.${field}`).join(', ');

export class ProductModel {
  // ---------------------------------------------------------------------------
  // 0) CONSTANTES Y HELPERS
  // ---------------------------------------------------------------------------

  static defaultTariffCode = '01';

  /** Lista de nombres a excluir en casi todas las consultas públicas */
  static excludedNames = [
    'DAMASCO',
    'BAMBOO',
    'MARRAKESH',
    'CLEMENTINE'
  ];

  /**
   * Marcas completamente excluidas de la web.
   *
   * Cualquier producto cuyo codmarca sea CTL:
   * - no aparece en listados
   * - no aparece en búsquedas
   * - no aparece en filtros
   * - no aparece por colección
   * - no puede recuperarse por ID
   * - no aparece como variante/color
   * - no aparece en confección
   */
  static excludedBrandCodes = [
    'CTL'
  ];

  static holidayNamePrefixes = [
    'ADELFAS',
    'GENESIS',
  ];

  static normalizeTariffCode(codtarifa) {
    const value = String(codtarifa ?? '').trim();
    return value || this.defaultTariffCode;
  }

  /**
   * Normaliza un código de marca para comparaciones internas.
   */
  static normalizeBrandCode(codmarca) {
    return String(codmarca ?? '')
      .trim()
      .toUpperCase();
  }

  /**
   * Normaliza valores de estado como:
   * S, N, s, n, null, espacios, etc.
   */
  static normalizeProductStatus(value) {
    return String(value ?? '')
      .trim()
      .toUpperCase();
  }

  /**
   * Un producto no debe formar parte del catálogo público
   * si está marcado como obsoleto o dado de baja.
   */
  static isUnavailableProduct(product) {
    return (
      this.normalizeProductStatus(
        product?.obsoleto
      ) === 'S'
    );
  }

  /**
   * Obtiene el prefijo/alias SQL de una columna.
   *
   * Ejemplos:
   * p."codmarca" -> p.
   * "codmarca"   -> ''
   */
  static getColumnQualifier(column = '') {
    const value =
      String(column).trim();

    const lastDot =
      value.lastIndexOf('.');

    if (lastDot === -1) {
      return '';
    }

    return value.slice(
      0,
      lastDot + 1
    );
  }

  /**
   * Excluye productos obsoletos o dados de baja.
   *
   * Se usa COALESCE porque algunos registros antiguos
   * pueden tener estos campos a NULL.
   */
  static getAvailableProductClause(
    referenceColumn = '"codmarca"'
  ) {
    const qualifier =
      this.getColumnQualifier(
        referenceColumn
      );

    return `
    COALESCE(
      UPPER(
        TRIM(
          ${qualifier}"obsoleto"
        )
      ),
      'N'
    ) <> 'S'
  `;
  }

  /**
   * Comprueba si una marca está completamente excluida de la web.
   */
  static isExcludedBrandCode(codmarca) {
    const normalizedCode =
      this.normalizeBrandCode(
        codmarca
      );

    return this.excludedBrandCodes.some(
      code =>
        this.normalizeBrandCode(
          code
        ) === normalizedCode
    );
  }

  /**
   * Devuelve la condición SQL reutilizable para excluir marcas.
   */
  static getExcludedBrandClause(
    column = '"codmarca"'
  ) {
    if (
      !Array.isArray(
        this.excludedBrandCodes
      ) ||
      this.excludedBrandCodes.length === 0
    ) {
      return 'TRUE';
    }

    const codes =
      this.excludedBrandCodes
        .map(
          code =>
            this.normalizeBrandCode(
              code
            )
        )
        .filter(Boolean)
        .map(
          code =>
            `'${code.replace(
              /'/g,
              "''"
            )}'`
        );

    if (
      codes.length === 0
    ) {
      return 'TRUE';
    }

    return `
      UPPER(
        TRIM(
          COALESCE(${column}, '')
        )
      ) NOT IN (${codes.join(', ')})
    `;
  }

  /**
   * Normaliza el nombre de una colección para comparaciones internas.
   */
  static normalizeCollectionName(collection) {
    return normalizeCollectionName(collection);
  }

  /**
   * Comprueba si una colección está oculta.
   */
  static isHiddenCollection(
    collection
  ) {
    const normalizedCollection =
      this.normalizeCollectionName(
        collection
      );

    if (
      !normalizedCollection
    ) {
      return false;
    }

    return hiddenCollections.some(
      hiddenCollection =>
        this.normalizeCollectionName(
          hiddenCollection
        ) === normalizedCollection
    );
  }

  /**
   * Condición SQL para excluir colecciones ocultas.
   */
  static getHiddenCollectionsClause(column = '"coleccion"') {
    if (
      !Array.isArray(hiddenCollections) ||
      hiddenCollections.length === 0
    ) {
      return 'TRUE';
    }

    const collections = [...new Set(
      hiddenCollections
        .map(collection => this.normalizeCollectionName(collection))
        .filter(Boolean)
    )].map(collection => `'${collection.replace(/'/g, "''")}'`);

    if (collections.length === 0) {
      return 'TRUE';
    }

    return `
    UPPER(
      TRIM(
        REGEXP_REPLACE(
          unaccent(
            REGEXP_REPLACE(
              COALESCE(${column}, ''),
              '[[:space:]]*[''´’‘\`ʼ＇][[:space:]]*',
              '''',
              'g'
            )
          ),
          '[[:space:]]+',
          ' ',
          'g'
        )
      )
    ) NOT IN (${collections.join(', ')})
  `;
  }

  /**
   * Condición común del catálogo público.
   *
   * Incluye:
   * - marcas visibles
   * - colecciones visibles
   * - productos no obsoletos
   * - productos no dados de baja
   */
  static getPublicCatalogClause({
    brandColumn = '"codmarca"',
    collectionColumn = '"coleccion"',
  } = {}) {
    return `
      (
        ${this.getExcludedBrandClause(
      brandColumn
    )}
      )

      AND

      (
        ${this.getHiddenCollectionsClause(
      collectionColumn
    )}
      )

      AND

      (
        ${this.getAvailableProductClause(
      brandColumn
    )}
      )
    `;
  }

  /**
   * Producto válido para filtros y catálogo filtrado.
   *
   * Requisitos:
   * - nombre no nulo
   * - nombre no vacío
   * - nombre no compuesto únicamente por espacios
   * - producto no obsoleto
   */
  static getFilterableProductClause({
    nameColumn = '"nombre"',
    obsoleteColumn = '"obsoleto"',
  } = {}) {
    return `
      NULLIF(
        TRIM(
          COALESCE(
            ${nameColumn}::text,
            ''
          )
        ),
        ''
      ) IS NOT NULL

      AND UPPER(
        TRIM(
          COALESCE(
            ${obsoleteColumn}::text,
            ''
          )
        )
      ) <> 'S'
    `;
  }

  static async getTariffCodeForCustomer(
    codclien
  ) {
    const customerCode =
      String(
        codclien ?? ''
      ).trim();

    if (
      !customerCode
    ) {
      return this.defaultTariffCode;
    }

    const {
      rows
    } =
      await pool.query(
        `
          SELECT
            NULLIF(
              TRIM(c."codtarifa"),
              ''
            ) AS codtarifa
          FROM clientes c
          WHERE c."codclien" = $1
          LIMIT 1;
        `,
        [
          customerCode
        ]
      );

    return this.normalizeTariffCode(
      rows[0]?.codtarifa
    );
  }

  static getHolidayNameClause(
    startIndex = 1
  ) {
    if (
      !this.holidayNamePrefixes ||
      this.holidayNamePrefixes.length === 0
    ) {
      return {
        clause: 'TRUE',
        values: []
      };
    }

    const patterns =
      this.holidayNamePrefixes.map(
        prefix =>
          `${prefix.toUpperCase()}%`
      );

    return {
      clause:
        `UPPER(unaccent("nombre")) LIKE ANY($${startIndex})`,

      values: [
        patterns
      ],
    };
  }

  static getExcludedNamesClause(
    startIndex = 1
  ) {
    const placeholders =
      this.excludedNames.map(
        (
          _,
          index
        ) =>
          `$${index + startIndex}`
      );

    return {
      clause:
        `"nombre" NOT IN (${placeholders.join(', ')})`,

      values: [
        ...this.excludedNames
      ],
    };
  }

  static async attachImages(
    product,
    tipos = [
      'PRODUCTO_BAJA'
    ]
  ) {
    const want =
      Array.isArray(
        tipos
      )
        ? tipos
        : [
          tipos
        ];

    try {
      const lookups =
        await Promise.all(
          want.map(
            codclaarchivo =>
              ImagenModel
                .getByCodproduAndCodclaarchivo({
                  codprodu:
                    product.codprodu,

                  codclaarchivo,
                })
          )
        );

      const result = {
        ...product
      };

      lookups.forEach(
        (
          img,
          index
        ) => {
          const quality =
            want[index];

          const key =
            quality ===
              'PRODUCTO_BUENA'
              ? 'imageBuena'
              : 'imageBaja';

          result[key] =
            img?.url ??
            null;
        }
      );

      return result;
    } catch {
      return {
        ...product,
        imageBuena: null,
        imageBaja: null
      };
    }
  }

  static async getByCodes({
    codes,
    tariffCode =
    this.defaultTariffCode
  }) {
    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const sql = `
      SELECT
        ${aliasedCatalogColumns},
        tp."pvp" AS "precioMetro"

      FROM productos p

      LEFT JOIN tarprodu tp
        ON tp."codprodu" = p."codprodu"
       AND tp."codtarifa" = $2

      WHERE
        p."codprodu" = ANY($1::text[])

        AND ${brandExclusion}

      ORDER BY
        array_position(
          $1::text[],
          p."codprodu"
        );
    `;

    const {
      rows
    } =
      await pool.query(
        sql,
        [
          codes,
          resolvedTariffCode
        ]
      );

    return rows;
  }

  // ---------------------------------------------------------------------------
  // 1) LECTURAS BÁSICAS / LISTADOS
  // ---------------------------------------------------------------------------

  static async getAll({
    CodFamil,
    CodSubFamil,
    requiredLimit = 16,
    offset = 0
  }) {
    const accumulatedProducts =
      [];

    const brandExclusion =
      this.getPublicCatalogClause();

    try {
      while (
        accumulatedProducts.length <
        requiredLimit
      ) {
        let query =
          `SELECT DISTINCT ON ("nombre") ${catalogColumns} ` +
          'FROM productos ' +
          'WHERE "nombre" IS NOT NULL ' +
          'AND "nombre" <> \'\' ' +
          `AND ${brandExclusion}`;

        const params =
          [];

        let index =
          1;

        if (
          CodFamil
        ) {
          query +=
            ` AND "codfamil" = $${index++}`;

          params.push(
            CodFamil
          );
        }

        if (
          CodSubFamil
        ) {
          query +=
            ` AND "codsubfamil" = $${index++}`;

          params.push(
            CodSubFamil
          );
        }

        const exclusion =
          this.getExcludedNamesClause(
            index
          );

        query +=
          ` AND ${exclusion.clause}`;

        params.push(
          ...exclusion.values
        );

        index +=
          exclusion.values.length;

        query += `
          ORDER BY "nombre", "codprodu"
          LIMIT $${index++}
          OFFSET $${index++}
        `;

        params.push(
          requiredLimit,
          offset
        );

        const {
          rows
        } =
          await pool.query(
            query,
            params
          );

        if (
          rows.length === 0
        ) {
          break;
        }

        accumulatedProducts.push(
          ...rows
        );

        offset +=
          rows.length;
      }

      return accumulatedProducts.slice(
        0,
        requiredLimit
      );
    } catch (
    error
    ) {
      console.error(
        'Error fetching products:',
        error
      );

      throw new Error(
        'Error fetching products'
      );
    }
  }

  static async getById({
    id,
    res,
    tariffCode =
    this.defaultTariffCode
  }) {
    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const cacheKey =
      `product:${id}:tarifa:${resolvedTariffCode}`;

    if (
      res?.cache
    ) {
      const cached =
        await res.cache.get(
          cacheKey
        );

      if (
        cached
      ) {
        if (
          this.isExcludedBrandCode(
            cached.codmarca
          ) ||
          this.isHiddenCollection(
            cached.coleccion
          ) ||
          this.isUnavailableProduct(
            cached
          )
        ) {
          await res.cache.del?.(
            cacheKey
          );
        } else {
          res.set?.(
            'Cache-Control',
            'public, max-age=3600'
          );

          return cached;
        }
      }
    }

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const sql = `
      SELECT
        ${aliasedCatalogColumns},
        tp."pvp" AS "precioMetro"

      FROM productos p

      LEFT JOIN tarprodu tp
        ON tp."codprodu" = p."codprodu"
       AND tp."codtarifa" = $2

      WHERE
        p."codprodu" = $1

        AND ${brandExclusion}

      LIMIT 1;
    `;

    const {
      rows
    } =
      await pool.query(
        sql,
        [
          id,
          resolvedTariffCode
        ]
      );

    if (
      !rows.length
    ) {
      return null;
    }

    const product =
      rows[0];

    if (
      res?.cache
    ) {
      await res.cache.set(
        cacheKey,
        product
      );
    }

    res?.set?.(
      'Cache-Control',
      'public, max-age=3600'
    );

    return product;
  }

  static async getByCodFamil(
    codfamil
  ) {
    const exclusion =
      this.getExcludedNamesClause(
        2
      );

    const brandExclusion =
      this.getPublicCatalogClause();

    const query = `
      SELECT ${catalogColumns}
      FROM productos

      WHERE "codfamil" = $1

        AND "nombre" IS NOT NULL
        AND "nombre" <> ''

        AND ${brandExclusion}

        AND ${exclusion.clause}
    `;

    const {
      rows
    } =
      await pool.query(
        query,
        [
          codfamil,
          ...exclusion.values
        ]
      );

    return rows;
  }

  static async getByType({
    type,
    limit = 16,
    offset = 0
  }) {
    const brandExclusion =
      this.getPublicCatalogClause();

    let query =
      `SELECT DISTINCT ON ("nombre") ${catalogColumns} ` +
      'FROM productos ' +
      'WHERE "nombre" IS NOT NULL ' +
      'AND "nombre" <> \'\' ' +
      `AND ${brandExclusion}`;

    const params =
      [];

    let index =
      1;

    if (
      type ===
      'papel'
    ) {
      query += `
        AND "tipo" = 'WALLPAPER'
      `;
    } else if (
      type ===
      'telas'
    ) {
      query += `
        AND "tipo" <> 'WALLPAPER'
      `;
    }

    const exclusion =
      this.getExcludedNamesClause(
        index
      );

    query += `
      AND ${exclusion.clause}
    `;

    params.push(
      ...exclusion.values
    );

    index +=
      exclusion.values.length;

    query += `
      ORDER BY
        "nombre",
        "codprodu"

      LIMIT $${index++}
      OFFSET $${index++}
    `;

    params.push(
      limit,
      offset
    );

    const {
      rows
    } =
      await pool.query(
        query,
        params
      );

    return {
      products:
        rows,

      total:
        rows.length
    };
  }

  static async getByCollectionExact(
    coleccion
  ) {
    const exclusion =
      this.getExcludedNamesClause(
        2
      );

    const brandExclusion =
      this.getPublicCatalogClause();

    const query = `
      SELECT DISTINCT ON ("nombre")
        *

      FROM productos

      WHERE coleccion = $1

        AND nombre IS NOT NULL

        AND ${brandExclusion}

        AND ${exclusion.clause}

      ORDER BY
        "nombre",
        "codprodu"
    `;

    const {
      rows
    } =
      await pool.query(
        query,
        [
          coleccion,
          ...exclusion.values
        ]
      );

    return rows;
  }

  static async getByCollectionExcluding({
    coleccion,
    excludeCodprodu
  }) {
    const exclusion =
      this.getExcludedNamesClause(
        3
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const query = `
      SELECT DISTINCT ON (
        p.nombre
      )
        ${aliasedCatalogColumns}

      FROM productos p

      WHERE
        lower(
          p.coleccion
        ) =
        lower($1)

        AND p.codprodu <> $2

        AND p.nombre IS NOT NULL
        AND p.nombre <> ''

        AND ${brandExclusion}

        AND ${exclusion.clause}

        AND EXISTS (
          SELECT 1

          FROM imagenesproductoswebp i

          WHERE
            i.codprodu =
              p.codprodu

            AND
            i.codclaarchivo =
              'PRODUCTO_BUENA'
        )
    `;

    const values = [
      coleccion,
      excludeCodprodu,
      ...exclusion.values
    ];

    const {
      rows
    } =
      await pool.query(
        query,
        values
      );

    const withImages =
      await Promise.all(
        rows.map(
          product =>
            this.attachImages(
              product,
              [
                'PRODUCTO_BUENA',
                'PRODUCTO_BAJA'
              ]
            )
        )
      );

    return withImages;
  }

  static async getProductByCollection({
    coleccion
  }) {
    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const sql = `
      SELECT DISTINCT ON (
        p.nombre
      )
        ${aliasedCatalogColumns}

      FROM productos p

      WHERE
        TRIM(
          p.coleccion
        )
        ILIKE
        TRIM($1)

        AND p.nombre IS NOT NULL
        AND p.nombre <> ''

        AND ${brandExclusion}

      ORDER BY
        p.nombre,
        p.codprodu;
    `;

    const {
      rows
    } =
      await pool.query(
        sql,
        [
          coleccion
        ]
      );

    const withImages =
      await Promise.all(
        rows.map(
          product =>
            this.attachImages(
              product,
              [
                'PRODUCTO_BUENA',
                'PRODUCTO_BAJA'
              ]
            )
        )
      );

    return withImages;
  }

  static async getSimilarByStyle({
    estilo,
    excludeNombre,
    excludeColeccion,
    limit = 4
  }) {
    const exclusion =
      this.getExcludedNamesClause(
        5
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const query = `
      SELECT DISTINCT ON (
        p.nombre
      )
        ${aliasedCatalogColumns}

      FROM productos p

      WHERE
        lower(
          p.estilo
        ) =
        lower($1)

        AND
        lower(
          p.nombre
        ) <>
        lower($2)

        AND p.coleccion <> $3

        AND ${brandExclusion}

        AND ${exclusion.clause}

        AND EXISTS (
          SELECT 1

          FROM imagenesproductoswebp i

          WHERE
            i.codprodu =
              p.codprodu

            AND
            i.codclaarchivo =
              'PRODUCTO_BAJA'
        )

      LIMIT $4
    `;

    const values = [
      estilo,
      excludeNombre,
      excludeColeccion,
      limit,
      ...exclusion.values
    ];

    const {
      rows
    } =
      await pool.query(
        query,
        values
      );

    const withImages =
      await Promise.all(
        rows.map(
          product =>
            this.attachImages(
              product,
              [
                'PRODUCTO_BUENA',
                'PRODUCTO_BAJA'
              ]
            )
        )
      );

    return withImages;
  }

  static async getHolidayProducts({
    limit = 16,
    offset = 0
  }) {
    if (
      !this.holidayNamePrefixes ||
      this.holidayNamePrefixes.length === 0
    ) {
      return {
        products: [],
        total: 0
      };
    }

    const brandExclusion =
      this.getPublicCatalogClause();

    let where = `
      "nombre" IS NOT NULL
      AND "nombre" <> ''

      AND ${brandExclusion}
    `;

    const params =
      [];

    let index =
      1;

    const exclusion =
      this.getExcludedNamesClause(
        index
      );

    where += `
      AND ${exclusion.clause}
    `;

    params.push(
      ...exclusion.values
    );

    index +=
      exclusion.values.length;

    const patterns =
      this.holidayNamePrefixes.map(
        prefix =>
          `${prefix.toUpperCase()}%`
      );

    where += `
      AND
      UPPER(
        unaccent(
          "nombre"
        )
      )
      LIKE ANY($${index++})
    `;

    params.push(
      patterns
    );

    const countQuery = `
      SELECT
        COUNT(
          DISTINCT "codprodu"
        )::int AS total

      FROM productos

      WHERE ${where}
    `;

    const {
      rows: countRows
    } =
      await pool.query(
        countQuery,
        params
      );

    const total =
      countRows[0]?.total ||
      0;

    const dataQuery = `
      SELECT DISTINCT ON (
        "nombre"
      )
        ${catalogColumns},
        TRUE AS "isChristmas"

      FROM productos

      WHERE ${where}

      ORDER BY
        "nombre",
        "codprodu"

      LIMIT $${index++}
      OFFSET $${index++}
    `;

    const dataParams = [
      ...params,
      limit,
      offset
    ];

    const {
      rows
    } =
      await pool.query(
        dataQuery,
        dataParams
      );

    const withImages =
      await Promise.all(
        rows.map(
          product =>
            this.attachImages(
              product,
              [
                'PRODUCTO_BAJA'
              ]
            )
        )
      );

    return {
      products:
        withImages,

      total
    };
  }

  // ---------------------------------------------------------------------------
  // 2) BÚSQUEDAS
  // ---------------------------------------------------------------------------

  static async search({
    query,
    limit = 10,
    offset = 0,
    res
  }) {
    if (
      !query ||
      query.trim() === ''
    ) {
      return {
        products: [],
        total: 0
      };
    }

    const searchString =
      `%${query}%`;

    const exclusion =
      this.getExcludedNamesClause(
        2
      );

    const brandExclusion =
      this.getPublicCatalogClause();

    const baseSql = `
      SELECT
        ${catalogColumns},

        similarity(
          unaccent(
            upper(
              nombre ||
              ' ' ||
              COALESCE(
                tonalidad,
                ''
              )
            )
          ),

          unaccent(
            upper($1)
          )
        ) AS sim

      FROM productos

      WHERE (
        unaccent(
          upper(nombre)
        )
        LIKE
        unaccent(
          upper($1)
        )

        OR

        unaccent(
          upper(coleccion)
        )
        LIKE
        unaccent(
          upper($1)
        )

        OR

        unaccent(
          upper(tonalidad)
        )
        LIKE
        unaccent(
          upper($1)
        )

        OR

        unaccent(
          upper(
            nombre ||
            ' ' ||
            COALESCE(
              tonalidad,
              ''
            )
          )
        )
        LIKE
        unaccent(
          upper($1)
        )
      )

        AND nombre IS NOT NULL
        AND nombre <> ''

        AND ${brandExclusion}

        AND ${exclusion.clause}

      ORDER BY
        sim DESC,
        nombre,
        codprodu

      LIMIT $${2 + exclusion.values.length}
      OFFSET $${3 + exclusion.values.length}
    `;

    const params = [
      searchString,
      ...exclusion.values,
      limit,
      offset
    ];

    const {
      rows
    } =
      await pool.query(
        baseSql,
        params
      );

    const filteredRows =
      rows.filter(
        row =>
          row.sim >= 0.3 ||
          rows[0]
      );

    const defaultImg =
      'https://bassari.eu/ImagenesTelasCjmw/ICONOS/00_ICONOS_USADOS_EN_WEB/04_ICONOS_USADOS_EN_DIFERENTES_SITIOS/ProductoNoEncontrado.webp';

    const productsWithImages =
      await Promise.all(
        filteredRows.map(
          async product => {
            try {
              const img =
                await ImagenModel
                  .getByCodproduAndCodclaarchivo({
                    codprodu:
                      product.codprodu,

                    codclaarchivo:
                      'PRODUCTO_BAJA',
                  });

              return {
                ...product,

                image:
                  img?.url ??
                  defaultImg
              };
            } catch {
              return {
                ...product,

                image:
                  defaultImg
              };
            }
          }
        )
      );

    return {
      products:
        productsWithImages,

      total:
        productsWithImages.length
    };
  }

  static async searchQuick({
    query,
    prodLimit = 20,
    colLimit = 10
  }) {
    const term =
      (query || '').trim();

    if (
      !term
    ) {
      return {
        products: [],
        collections: []
      };
    }

    const safeProdLimit =
      Math.min(
        Math.max(
          Number(
            prodLimit
          ) || 20,
          1
        ),
        20
      );

    const safeColLimit =
      Math.min(
        Math.max(
          Number(
            colLimit
          ) || 10,
          1
        ),
        10
      );

    const tokens =
      term
        .split(/\s+/)
        .filter(Boolean);

    const norms =
      tokens.map(
        token =>
          `%${token}%`
      );

    const exclusion =
      this.getExcludedNamesClause(
        tokens.length + 1
      );

    const limitIndex =
      tokens.length +
      exclusion.values.length +
      1;

    const tokenConditions =
      tokens
        .map(
          (
            _,
            index
          ) => `
            (
              unaccent(
                upper(
                  COALESCE(
                    p.nombre,
                    ''
                  )
                )
              )
              LIKE
              unaccent(
                upper(
                  $${index + 1}
                )
              )

              OR

              unaccent(
                upper(
                  COALESCE(
                    p.tonalidad,
                    ''
                  )
                )
              )
              LIKE
              unaccent(
                upper(
                  $${index + 1}
                )
              )
            )
          `
        )
        .join(' AND ');

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const sqlProducts = `
      SELECT DISTINCT ON (
        p.nombre
      )
        p.codprodu,
        p.nombre,
        p.coleccion,
        p.tonalidad

      FROM productos p

      WHERE
        (${tokenConditions})

        AND p.nombre IS NOT NULL
        AND TRIM(p.nombre) <> ''

        AND ${brandExclusion}

        AND ${exclusion.clause}

      ORDER BY
        p.nombre,
        p.codprodu

      LIMIT $${limitIndex}
    `;

    const prodParams = [
      ...norms,
      ...exclusion.values,
      safeProdLimit
    ];

    const {
      rows: prodRows
    } =
      await pool.query(
        sqlProducts,
        prodParams
      );

    const products =
      await Promise.all(
        prodRows.map(
          async product => {
            try {
              const low =
                await ImagenModel
                  .getByCodproduAndCodclaarchivo({
                    codprodu:
                      product.codprodu,

                    codclaarchivo:
                      'PRODUCTO_BAJA'
                  });

              return {
                ...product,

                image:
                  low?.url ??
                  null
              };
            } catch {
              return {
                ...product,

                image:
                  null
              };
            }
          }
        )
      );

    const collectionBrandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          '"codmarca"',

        collectionColumn:
          '"coleccion"',
      });

    const sqlCollections = `
      SELECT DISTINCT
        UPPER(
          TRIM(
            coleccion
          )
        ) AS coleccion

      FROM productos

      WHERE
        coleccion IS NOT NULL

        AND
        TRIM(
          coleccion
        ) <> ''

        AND
        unaccent(
          upper(
            coleccion
          )
        )
        LIKE
        unaccent(
          upper(
            $1
          )
        )

        AND ${collectionBrandExclusion}

      ORDER BY
        coleccion

      LIMIT $2
    `;

    const {
      rows: colRows
    } =
      await pool.query(
        sqlCollections,
        [
          `%${term}%`,
          safeColLimit
        ]
      );

    const collections =
      colRows
        .map(
          row =>
            row.coleccion
        )
        .filter(Boolean);

    return {
      products,
      collections
    };
  }

  static async searchProducts({
    query,
    limit = 16,
    offset = 0
  }) {
    const term =
      (query || '').trim();

    if (
      !term
    ) {
      return {
        products: [],
        total: 0
      };
    }

    const tokens =
      term
        .split(/\s+/)
        .filter(Boolean);

    const norms =
      tokens.map(
        token =>
          `%${token}%`
      );

    const exclusion =
      this.getExcludedNamesClause(
        tokens.length + 1
      );

    const tokenConditions =
      tokens
        .map(
          (
            _,
            index
          ) => `
            (
              unaccent(
                upper(
                  COALESCE(
                    p.nombre,
                    ''
                  )
                )
              )
              LIKE
              unaccent(
                upper(
                  $${index + 1}
                )
              )

              OR

              unaccent(
                upper(
                  COALESCE(
                    p.tonalidad,
                    ''
                  )
                )
              )
              LIKE
              unaccent(
                upper(
                  $${index + 1}
                )
              )

              OR

              unaccent(
                upper(
                  COALESCE(
                    p.coleccion,
                    ''
                  )
                )
              )
              LIKE
              unaccent(
                upper(
                  $${index + 1}
                )
              )
            )
          `
        )
        .join(' AND ');

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const whereClause = `
      (${tokenConditions})

      AND p.nombre IS NOT NULL
      AND TRIM(p.nombre) <> ''

      AND ${brandExclusion}

      AND ${exclusion.clause}
    `;

    const baseParams = [
      ...norms,
      ...exclusion.values
    ];

    const countQuery = `
      SELECT
        COUNT(
          DISTINCT p.nombre
        )::int AS total

      FROM productos p

      WHERE ${whereClause}
    `;

    const {
      rows: countRows
    } =
      await pool.query(
        countQuery,
        baseParams
      );

    const total =
      countRows[0]?.total ||
      0;

    const limitIndex =
      baseParams.length + 1;

    const offsetIndex =
      baseParams.length + 2;

    const dataQuery = `
      SELECT DISTINCT ON (
        p.nombre
      )
        ${aliasedCatalogColumns}

      FROM productos p

      WHERE ${whereClause}

      ORDER BY
        p.nombre,
        p.codprodu

      LIMIT $${limitIndex}
      OFFSET $${offsetIndex}
    `;

    const dataParams = [
      ...baseParams,
      limit,
      offset
    ];

    const {
      rows
    } =
      await pool.query(
        dataQuery,
        dataParams
      );

    if (
      total === 0
    ) {
      const fallbackExclusion =
        this.getExcludedNamesClause(
          2
        );

      const fallbackBrandExclusion =
        this.getPublicCatalogClause({
          brandColumn:
            'p."codmarca"',

          collectionColumn:
            'p."coleccion"',
        });

      const fallbackWhere = `
        lower(
          TRIM(
            p.coleccion
          )
        )
        =
        lower(
          TRIM($1)
        )

        AND p.nombre IS NOT NULL
        AND TRIM(p.nombre) <> ''

        AND ${fallbackBrandExclusion}

        AND ${fallbackExclusion.clause}
      `;

      const fallbackBaseParams = [
        term,
        ...fallbackExclusion.values
      ];

      const {
        rows:
        fallbackCountRows
      } =
        await pool.query(
          `
            SELECT
              COUNT(
                DISTINCT p.nombre
              )::int AS total

            FROM productos p

            WHERE ${fallbackWhere}
          `,
          fallbackBaseParams
        );

      const fallbackTotal =
        fallbackCountRows[0]?.total ||
        0;

      const fallbackLimitIndex =
        fallbackBaseParams.length +
        1;

      const fallbackOffsetIndex =
        fallbackBaseParams.length +
        2;

      const {
        rows:
        collectionRows
      } =
        await pool.query(
          `
            SELECT DISTINCT ON (
              p.nombre
            )
              ${aliasedCatalogColumns}

            FROM productos p

            WHERE ${fallbackWhere}

            ORDER BY
              p.nombre,
              p.codprodu

            LIMIT $${fallbackLimitIndex}
            OFFSET $${fallbackOffsetIndex}
          `,
          [
            ...fallbackBaseParams,
            limit,
            offset
          ]
        );

      return {
        products:
          collectionRows,

        total:
          fallbackTotal
      };
    }

    return {
      products:
        rows,

      total
    };
  }

  // ---------------------------------------------------------------------------
  // 3) CONFECCIÓN / TARIFAS
  // ---------------------------------------------------------------------------

  static defaultLinings = [
    'HUSKY',
    'AGATA',
    'DUNE'
  ];

  static async searchLiningsByNamesAndQuery({
    names = [],
    q = '',
    limit = 80,
    tariffCode =
    this.defaultTariffCode
  }) {
    const term =
      `%${String(
        q || ''
      ).trim()}%`;

    const exclusion =
      this.getExcludedNamesClause(
        1
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    let where = `
      p."nombre" IS NOT NULL
      AND p."nombre" <> ''

      AND ${brandExclusion}

      AND ${exclusion.clause}
    `;

    const params = [
      ...exclusion.values
    ];

    let i =
      exclusion.values.length +
      1;

    if (
      q &&
      q.trim()
    ) {
      where += `
        AND
        unaccent(
          upper(
            p."nombre"
          )
        )
        LIKE
        unaccent(
          upper(
            $${i++}
          )
        )
      `;

      params.push(
        term
      );
    }

    if (
      Array.isArray(
        names
      ) &&
      names.length > 0
    ) {
      where += `
        AND
        p."nombre" =
        ANY($${i++})
      `;

      params.push(
        names
      );
    }

    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const tariffParamIndex =
      i++;

    params.push(
      resolvedTariffCode
    );

    const sql = `
      SELECT DISTINCT ON (
        p."nombre"
      )
        p."codprodu",
        p."nombre",
        p."coleccion",
        tp."pvp" AS "precioMetroRaw",
        p."ancho",
        p."tipo",
        p."estilo"

      FROM productos p

      LEFT JOIN tarprodu tp
        ON tp."codprodu" =
           p."codprodu"

       AND tp."codtarifa" =
           $${tariffParamIndex}

      WHERE ${where}

      ORDER BY
        p."nombre",
        p."codprodu"

      LIMIT $${i}
    `;

    params.push(
      limit
    );

    const {
      rows
    } =
      await pool.query(
        sql,
        params
      );

    const items =
      await Promise.all(
        rows.map(
          async product => {
            const withImg =
              await this.attachImages(
                product,
                [
                  'PRODUCTO_BAJA'
                ]
              );

            const num =
              Number(
                String(
                  product.precioMetroRaw ??
                  ''
                ).replace(
                  ',',
                  '.'
                )
              );

            return {
              id:
                withImg.codprodu,

              codprodu:
                withImg.codprodu,

              name:
                withImg.nombre,

              collection:
                withImg.coleccion,

              ancho:
                product.ancho ??
                null,

              pricePerMeter:
                Number.isFinite(
                  num
                )
                  ? num
                  : null,

              imageUrl:
                withImg.imageBaja ||
                null
            };
          }
        )
      );

    return items;
  }

  static async searchWallpapersAll({
    limit = 80,
    tariffCode =
    this.defaultTariffCode
  } = {}) {
    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const sql = `
      SELECT DISTINCT ON (
        p."nombre"
      )
        p."codprodu",
        p."nombre",
        p."coleccion",
        tp."pvp" AS "precioMetroRaw",
        p."ancho",
        p."tipo",
        p."estilo"

      FROM productos p

      LEFT JOIN tarprodu tp
        ON tp."codprodu" =
           p."codprodu"

       AND tp."codtarifa" =
           $2

      WHERE
        p."tipo" =
          'WALLPAPER'

        AND
        p."nombre" IS NOT NULL

        AND
        p."nombre" <> ''

        AND ${brandExclusion}

      ORDER BY
        p."nombre",
        p."codprodu"

      LIMIT $1
    `;

    const {
      rows
    } =
      await pool.query(
        sql,
        [
          limit,
          resolvedTariffCode
        ]
      );

    const items =
      await Promise.all(
        rows.map(
          async product => {
            const withImg =
              await this.attachImages(
                product,
                [
                  'PRODUCTO_BAJA'
                ]
              );

            return {
              id:
                product.codprodu,

              codprodu:
                product.codprodu,

              name:
                product.nombre,

              collection:
                product.coleccion,

              imageUrl:
                withImg.imageBaja ||
                null,

              price:
                product.precioMetroRaw != null
                  ? Number(
                    String(
                      product.precioMetroRaw
                    ).replace(
                      ',',
                      '.'
                    )
                  )
                  : null,

              width:
                product.ancho ??
                null,

              type:
                product.tipo ??
                null,

              style:
                product.estilo ??
                null
            };
          }
        )
      );

    return items;
  }

  static async getColorVariantsByProductId(
    productId
  ) {
    const brandExclusion =
      this.getPublicCatalogClause();

    const {
      rows: baseRows
    } =
      await pool.query(
        `
          SELECT
            "codprodu",
            "nombre"

          FROM productos

          WHERE
            "codprodu" = $1

            AND
            ${brandExclusion}

          LIMIT 1
        `,
        [
          productId
        ]
      );

    if (
      baseRows.length === 0
    ) {
      return [];
    }

    const base =
      baseRows[0];

    const variantBrandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const {
      rows
    } =
      await pool.query(
        `
          SELECT
            p."codprodu",
            p."nombre",
            p."tonalidad",
            p."colorprincipal"

          FROM productos p

          WHERE
            p."nombre" = $1

            AND
            ${variantBrandExclusion}

          ORDER BY
            p."tonalidad"
              NULLS LAST,

            p."codprodu"
        `,
        [
          base.nombre
        ]
      );

    const variants =
      await Promise.all(
        rows.map(
          async product => {
            const withImg =
              await this.attachImages(
                product,
                [
                  'PRODUCTO_BAJA'
                ]
              );

            return {
              id:
                withImg.codprodu,

              name:
                withImg.tonalidad ||
                withImg.colorprincipal ||
                'Color',

              hex:
                null,

              imageUrl:
                withImg.imageBaja ||
                null
            };
          }
        )
      );

    return variants;
  }

  static async searchUpholsteryByQuery({
    q = '',
    limit = 80,
    tariffCode =
    this.defaultTariffCode
  }) {
    const term =
      `%${String(
        q || ''
      ).trim()}%`;

    const exclusion =
      this.getExcludedNamesClause(
        1
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    let where = `
      p."nombre" IS NOT NULL
      AND p."nombre" <> ''

      AND ${brandExclusion}

      AND ${exclusion.clause}

      AND (
        CAST(
          p."mantenimiento"
          AS text
        )
        ILIKE
        '%TAPICERIA%'

        OR

        p."uso"
        ILIKE
        '%TAPICERIA%'
      )
    `;

    const params = [
      ...exclusion.values
    ];

    let i =
      exclusion.values.length +
      1;

    if (
      q &&
      q.trim()
    ) {
      where += `
        AND
        unaccent(
          upper(
            p."nombre"
          )
        )
        LIKE
        unaccent(
          upper(
            $${i++}
          )
        )
      `;

      params.push(
        term
      );
    }

    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const tariffParamIndex =
      i++;

    params.push(
      resolvedTariffCode
    );

    const sql = `
      SELECT DISTINCT ON (
        p."nombre"
      )
        p."codprodu",
        p."nombre",
        p."coleccion",
        tp."pvp" AS "precioMetroRaw"

      FROM productos p

      LEFT JOIN tarprodu tp
        ON tp."codprodu" =
           p."codprodu"

       AND tp."codtarifa" =
           $${tariffParamIndex}

      WHERE ${where}

      ORDER BY
        p."nombre",
        p."codprodu"

      LIMIT $${i}
    `;

    params.push(
      limit
    );

    const {
      rows
    } =
      await pool.query(
        sql,
        params
      );

    const items =
      await Promise.all(
        rows.map(
          async product => {
            const withImg =
              await this.attachImages(
                product,
                [
                  'PRODUCTO_BAJA'
                ]
              );

            const num =
              Number(
                String(
                  product.precioMetroRaw ??
                  ''
                ).replace(
                  ',',
                  '.'
                )
              );

            return {
              id:
                withImg.codprodu,

              codprodu:
                withImg.codprodu,

              name:
                withImg.nombre,

              collection:
                withImg.coleccion,

              pricePerMeter:
                Number.isFinite(
                  num
                )
                  ? num
                  : null,

              imageUrl:
                withImg.imageBaja ||
                null
            };
          }
        )
      );

    return items;
  }

  static async searchCurtainsByQuery({
    q = '',
    limit = 80,
    tariffCode =
    this.defaultTariffCode
  }) {
    const term =
      `%${String(
        q || ''
      ).trim()}%`;

    const exclusion =
      this.getExcludedNamesClause(
        1
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    let where = `
      p."nombre" IS NOT NULL
      AND p."nombre" <> ''

      AND ${brandExclusion}

      AND ${exclusion.clause}

      AND (
        CAST(
          p."mantenimiento"
          AS text
        )
        ILIKE
        '%CORTINA%'

        OR

        p."uso"
        ILIKE
        '%CORTINA%'
      )
    `;

    const params = [
      ...exclusion.values
    ];

    let i =
      exclusion.values.length +
      1;

    if (
      q &&
      q.trim()
    ) {
      where += `
        AND
        unaccent(
          upper(
            p."nombre"
          )
        )
        LIKE
        unaccent(
          upper(
            $${i++}
          )
        )
      `;

      params.push(
        term
      );
    }

    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const tariffParamIndex =
      i++;

    params.push(
      resolvedTariffCode
    );

    const sql = `
      SELECT DISTINCT ON (
        p."nombre"
      )
        p."codprodu",
        p."nombre",
        p."coleccion",
        p."ancho",
        tp."pvp" AS "precioMetroRaw"

      FROM productos p

      LEFT JOIN tarprodu tp
        ON tp."codprodu" =
           p."codprodu"

       AND tp."codtarifa" =
           $${tariffParamIndex}

      WHERE ${where}

      ORDER BY
        p."nombre",
        p."codprodu"

      LIMIT $${i}
    `;

    params.push(
      limit
    );

    const {
      rows
    } =
      await pool.query(
        sql,
        params
      );

    const items =
      await Promise.all(
        rows.map(
          async product => {
            const withImg =
              await this.attachImages(
                product,
                [
                  'PRODUCTO_BAJA'
                ]
              );

            const num =
              Number(
                String(
                  product.precioMetroRaw ??
                  ''
                ).replace(
                  ',',
                  '.'
                )
              );

            return {
              id:
                withImg.codprodu,

              codprodu:
                withImg.codprodu,

              name:
                withImg.nombre,

              collection:
                withImg.coleccion,

              ancho:
                product.ancho ??
                null,

              pricePerMeter:
                Number.isFinite(
                  num
                )
                  ? num
                  : null,

              imageUrl:
                withImg.imageBaja ||
                null
            };
          }
        )
      );

    return items;
  }

  static async getLiningsFeatured({
    names = [],
    limit = 80,
    tariffCode =
    this.defaultTariffCode
  }) {
    if (
      !Array.isArray(
        names
      ) ||
      names.length === 0
    ) {
      return [];
    }

    const list =
      names
        .map(
          name =>
            String(
              name
            ).trim()
        )
        .filter(Boolean);

    if (
      list.length === 0
    ) {
      return [];
    }

    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const brandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const sql = `
      SELECT DISTINCT ON (
        p."nombre"
      )
        p."codprodu" AS id,
        p."nombre" AS name,
        p."ancho",

        tp."pvp" AS "pricePerMeter",

        (
          SELECT
            i.ficadjunto

          FROM imagenesproductoswebp i

          WHERE
            i.codprodu =
              p.codprodu

            AND
            i.codclaarchivo =
              'PRODUCTO_BAJA'

          LIMIT 1
        ) AS "imageUrl"

      FROM productos p

      LEFT JOIN tarprodu tp
        ON tp."codprodu" =
           p."codprodu"

       AND tp."codtarifa" =
           $2

      WHERE
        p."nombre" =
        ANY($1)

        AND
        p."nombre" IS NOT NULL

        AND
        p."nombre" <> ''

        AND
        ${brandExclusion}

      ORDER BY
        p."nombre",
        p."codprodu"

      LIMIT $3
    `;

    const {
      rows
    } =
      await pool.query(
        sql,
        [
          list,
          resolvedTariffCode,
          limit
        ]
      );

    const order =
      new Map(
        list.map(
          (
            name,
            index
          ) => [
              name.toUpperCase(),
              index
            ]
        )
      );

    rows.sort(
      (
        a,
        b
      ) => {
        const ia =
          order.get(
            String(
              a.name ||
              ''
            ).toUpperCase()
          ) ??
          1e9;

        const ib =
          order.get(
            String(
              b.name ||
              ''
            ).toUpperCase()
          ) ??
          1e9;

        return ia - ib;
      }
    );

    return rows.map(
      row => {
        const num =
          Number(
            String(
              row.pricePerMeter ??
              ''
            ).replace(
              ',',
              '.'
            )
          );

        return {
          ...row,

          pricePerMeter:
            Number.isFinite(
              num
            )
              ? num
              : null
        };
      }
    );
  }

  static async getColors(
    productId,
    tariffCode =
      this.defaultTariffCode
  ) {
    const resolvedTariffCode =
      this.normalizeTariffCode(
        tariffCode
      );

    const brandExclusion =
      this.getPublicCatalogClause();

    const base =
      await pool.query(
        `
          SELECT
            "nombre"

          FROM productos

          WHERE
            "codprodu" = $1

            AND
            ${brandExclusion}

          LIMIT 1
        `,
        [
          productId
        ]
      );

    if (
      base.rows.length === 0
    ) {
      return [];
    }

    const nombre =
      base.rows[0].nombre;

    const variantBrandExclusion =
      this.getPublicCatalogClause({
        brandColumn:
          'p."codmarca"',

        collectionColumn:
          'p."coleccion"',
      });

    const {
      rows
    } =
      await pool.query(
        `
          SELECT
            p."codprodu" AS id,

            COALESCE(
              NULLIF(
                TRIM(
                  p."tonalidad"
                ),
                ''
              ),

              NULLIF(
                TRIM(
                  p."colorprincipal"
                ),
                ''
              ),

              'Color'
            ) AS name,

            tp."pvp" AS "precioMetroRaw",

            (
              SELECT
                i.ficadjunto

              FROM imagenesproductoswebp i

              WHERE
                i.codprodu =
                  p.codprodu

                AND
                i.codclaarchivo =
                  'PRODUCTO_BAJA'

              LIMIT 1
            ) AS "imageUrl"

          FROM productos p

          LEFT JOIN tarprodu tp
            ON tp."codprodu" =
               p."codprodu"

           AND tp."codtarifa" =
               $2

          WHERE
            p."nombre" = $1

            AND
            ${variantBrandExclusion}

          ORDER BY
            (
              p."tonalidad" IS NULL
              OR
              TRIM(
                p."tonalidad"
              ) = ''
            ) ASC,

            p."tonalidad"
              NULLS LAST,

            p."codprodu"
              ASC
        `,
        [
          nombre,
          resolvedTariffCode
        ]
      );

    return rows.map(
      row => {
        const num =
          Number(
            String(
              row.precioMetroRaw ??
              ''
            ).replace(
              ',',
              '.'
            )
          );

        return {
          id:
            row.id,

          name:
            row.name,

          hex:
            null,

          imageUrl:
            row.imageUrl ||
            null,

          pricePerMeter:
            Number.isFinite(
              num
            )
              ? num
              : null,
        };
      }
    );
  }

  // ---------------------------------------------------------------------------
  // 4) FILTROS
  // ---------------------------------------------------------------------------

  /**
   * Filtro general con paginación consistente.
   */
  static async filter(
    rawFilters = {},
    limit = 16,
    offset = 0
  ) {
    const toArray =
      value =>
        Array.isArray(
          value
        )
          ? value
          : [];

    const normalizeStringList = (
      values,
      {
        uppercase = false
      } = {}
    ) => {
      const seen =
        new Set();

      const list =
        [];

      toArray(
        values
      ).forEach(
        value => {
          if (
            value == null
          ) {
            return;
          }

          let str =
            String(
              value
            ).trim();

          if (
            !str
          ) {
            return;
          }

          if (
            uppercase
          ) {
            str =
              str.toUpperCase();
          }

          const key =
            str
              .normalize(
                'NFD'
              )
              .replace(
                /\p{Diacritic}/gu,
                ''
              )
              .toUpperCase();

          if (
            seen.has(
              key
            )
          ) {
            return;
          }

          seen.add(
            key
          );

          list.push(
            str
          );
        }
      );

      return list;
    };

    const normalizeNumberList =
      values => {
        const seen =
          new Set();

        const list =
          [];

        toArray(
          values
        ).forEach(
          value => {
            const num =
              Number(
                value
              );

            if (
              !Number.isFinite(
                num
              )
            ) {
              return;
            }

            if (
              seen.has(
                num
              )
            ) {
              return;
            }

            seen.add(
              num
            );

            list.push(
              num
            );
          }
        );

        return list;
      };

    const filters = {
      brand:
        normalizeStringList(
          rawFilters.brand,
          {
            uppercase:
              true
          }
        ),

      collection:
        normalizeStringList(
          rawFilters.collection
        ),

      color:
        normalizeStringList(
          rawFilters.color,
          {
            uppercase:
              true
          }
        ),

      codtipo:
        normalizeStringList(
          rawFilters.codtipo
        ),

      fabricType:
        normalizeStringList(
          rawFilters.fabricType,
          {
            uppercase:
              true
          }
        ),

      fabricPattern:
        normalizeStringList(
          rawFilters.fabricPattern,
          {
            uppercase:
              true
          }
        ),

      uso:
        normalizeStringList(
          rawFilters.uso,
          {
            uppercase:
              true
          }
        ),

      mantenimiento:
        normalizeStringList(
          rawFilters.mantenimiento
        ),

      martindale:
        normalizeNumberList(
          rawFilters.martindale
        ),
    };

    const brandExclusion =
      this.getPublicCatalogClause();

    const filterableProduct =
      this.getFilterableProductClause();

    let where = `
      ${filterableProduct}

      AND

      ${brandExclusion}
    `;

    const params =
      [];

    let index =
      1;

    if (
      filters.brand.length
    ) {
      where += `
        AND
        UPPER(
          TRIM(
            "codmarca"
          )
        ) =
        ANY($${index++})
      `;

      params.push(
        filters.brand
      );
    }

    if (
      filters.codtipo.length
    ) {
      where += `
        AND
        TRIM(
          "codtipo"::text
        ) =
        ANY($${index++})
      `;

      params.push(
        filters.codtipo
      );
    }

    if (
      filters.collection.length
    ) {
      where += `
        AND
        COALESCE(
          TRIM(
            "coleccion"
          ),
          ''
        )
        ILIKE
        ANY($${index++})
      `;

      params.push(
        filters.collection.map(
          collection =>
            `%${collection}%`
        )
      );
    }

    if (
      filters.color.length
    ) {
      where += `
        AND
        UPPER(
          TRIM(
            "colorprincipal"
          )
        ) =
        ANY($${index++})
      `;

      params.push(
        filters.color
      );
    }

    if (
      filters.fabricType.length
    ) {
      where += `
        AND
        UPPER(
          TRIM(
            "tipo"
          )
        ) =
        ANY($${index++})
      `;

      params.push(
        filters.fabricType
      );
    }

    if (
      filters.fabricPattern.length
    ) {
      where += `
        AND
        UPPER(
          TRIM(
            "estilo"
          )
        ) =
        ANY($${index++})
      `;

      params.push(
        filters.fabricPattern
      );
    }

    if (
      filters.uso.length
    ) {
      const usageColumn = `
        UPPER(
          COALESCE(
            TRIM(
              "uso"
            ),
            ''
          )
        )
      `;

      const usoConditions =
        filters.uso.map(
          value => {
            const placeholder =
              `$${index++}`;

            params.push(
              `%${value}%`
            );

            return `
              ${usageColumn}
              LIKE
              ${placeholder}
            `;
          }
        );

      if (
        usoConditions.length
      ) {
        where += `
          AND (
            ${usoConditions.join(
          ' OR '
        )}
          )
        `;
      }
    }

    if (
      filters.martindale.length
    ) {
      where += `
        AND
        "martindale"
        =
        ANY($${index++})
      `;

      params.push(
        filters.martindale
      );
    }

    if (
      filters.mantenimiento.length
    ) {
      where += `
        AND
        COALESCE(
          TRIM(
            "mantenimiento"::text
          ),
          ''
        )
        ILIKE
        ANY($${index++})
      `;

      params.push(
        filters.mantenimiento.map(
          mantenimiento =>
            `%${mantenimiento}%`
        )
      );
    }

    const exclusion =
      this.getExcludedNamesClause(
        index
      );

    where += `
      AND
      ${exclusion.clause}
    `;

    params.push(
      ...exclusion.values
    );

    index +=
      exclusion.values.length;

    const countQuery = `
      SELECT
        COUNT(
          DISTINCT "codprodu"
        )::int AS total

      FROM productos

      WHERE ${where}
    `;

    const {
      rows: countRows
    } =
      await pool.query(
        countQuery,
        params
      );

    const total =
      countRows[0]?.total ||
      0;

    const dataQuery = `
      SELECT DISTINCT ON (
        "nombre"
      )
        *

      FROM productos

      WHERE ${where}

      ORDER BY
        "nombre",
        "codprodu"

      LIMIT $${index++}
      OFFSET $${index++}
    `;

    const dataParams = [
      ...params,
      limit,
      offset
    ];

    const {
      rows
    } =
      await pool.query(
        dataQuery,
        dataParams
      );

    return {
      products:
        rows,

      total
    };
  }

  /**
   * Devuelve valores distintos para construir
   * los filtros del catálogo.
   *
   * Solo utiliza productos:
   * - con nombre válido
   * - no obsoletos
   * - no dados de baja
   * - de marcas visibles
   * - de colecciones visibles
   */
  static async getFilters() {
    const cleanValue =
      value => {
        if (
          value == null
        ) {
          return '';
        }

        if (
          typeof value ===
          'string'
        ) {
          return value.trim();
        }

        return String(
          value
        ).trim();
      };

    const splitMultiValue =
      value =>
        cleanValue(
          value
        )
          .split(
            /[;|/,\n\r]+/
          )
          .map(
            part =>
              part.trim()
          )
          .filter(Boolean);

    const uniqueList =
      values => {
        const seen =
          new Set();

        const list =
          [];

        values.forEach(
          value => {
            const cleaned =
              cleanValue(
                value
              );

            if (
              !cleaned
            ) {
              return;
            }

            const key =
              cleaned
                .normalize(
                  'NFD'
                )
                .replace(
                  /\p{Diacritic}/gu,
                  ''
                )
                .toUpperCase();

            if (
              seen.has(
                key
              )
            ) {
              return;
            }

            seen.add(
              key
            );

            list.push(
              cleaned
            );
          }
        );

        return list;
      };

    const brandExclusion =
      this.getPublicCatalogClause();

    const filterableProduct =
      this.getFilterableProductClause();

    try {
      const {
        rows: brands
      } =
        await pool.query(`
          SELECT DISTINCT
            TRIM(
              codmarca
            ) AS codmarca

          FROM productos

          WHERE
            codmarca IS NOT NULL

            AND
            TRIM(
              codmarca
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const {
        rows: collections
      } =
        await pool.query(`
          SELECT DISTINCT
            TRIM(
              coleccion
            ) AS coleccion

          FROM productos

          WHERE
            coleccion IS NOT NULL

            AND
            TRIM(
              coleccion
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const {
        rows: fabricTypes
      } =
        await pool.query(`
          SELECT DISTINCT
            TRIM(
              tipo
            ) AS tipo

          FROM productos

          WHERE
            tipo IS NOT NULL

            AND
            TRIM(
              tipo
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const {
        rows: fabricPatterns
      } =
        await pool.query(`
          SELECT DISTINCT
            TRIM(
              estilo
            ) AS estilo

          FROM productos

          WHERE
            estilo IS NOT NULL

            AND
            TRIM(
              estilo
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const {
        rows: martindale
      } =
        await pool.query(`
          SELECT DISTINCT
            martindale

          FROM productos

          WHERE
            martindale IS NOT NULL

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const {
        rows: colors
      } =
        await pool.query(`
          SELECT DISTINCT
            TRIM(
              colorprincipal
            ) AS colorprincipal

          FROM productos

          WHERE
            colorprincipal IS NOT NULL

            AND
            TRIM(
              colorprincipal
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const {
        rows: tonalidades
      } =
        await pool.query(`
          SELECT DISTINCT
            TRIM(
              tonalidad
            ) AS tonalidad

          FROM productos

          WHERE
            tonalidad IS NOT NULL

            AND
            TRIM(
              tonalidad
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const {
        rows: usosRaw
      } =
        await pool.query(`
          SELECT DISTINCT
            TRIM(
              uso
            ) AS uso

          FROM productos

          WHERE
            uso IS NOT NULL

            AND
            TRIM(
              uso
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const usageValues =
        uniqueList(
          usosRaw.flatMap(
            row =>
              splitMultiValue(
                row.uso
              )
          )
        );

      const {
        rows: mantenimientos
      } =
        await pool.query(`
          SELECT DISTINCT
            mantenimiento::text
              AS mantenimiento

          FROM productos

          WHERE
            mantenimiento IS NOT NULL

            AND
            TRIM(
              mantenimiento::text
            ) <> ''

            AND
            ${filterableProduct}

            AND
            ${brandExclusion}
        `);

      const maintenanceValues =
        uniqueList(
          mantenimientos.flatMap(
            row =>
              splitMultiValue(
                row.mantenimiento
              )
          )
        );

      return {
        brands:
          uniqueList(
            brands.map(
              row =>
                row.codmarca
            )
          ),

        collections:
          uniqueList(
            collections.map(
              row =>
                row.coleccion
            )
          ),

        fabricTypes:
          uniqueList(
            fabricTypes.map(
              row =>
                row.tipo
            )
          ),

        fabricPatterns:
          uniqueList(
            fabricPatterns.map(
              row =>
                row.estilo
            )
          ),

        martindaleValues: [
          ...new Set(
            martindale
              .map(
                row =>
                  Number(
                    row.martindale
                  )
              )
              .filter(
                Number.isFinite
              )
          )
        ],

        colors:
          uniqueList(
            colors.map(
              row =>
                row.colorprincipal
            )
          ),

        tonalidades:
          uniqueList(
            tonalidades.map(
              row =>
                row.tonalidad
            )
          ),

        uso:
          usageValues,

        mantenimientos:
          maintenanceValues,
      };
    } catch (
    error
    ) {
      console.error(
        'Error fetching filters:',
        error
      );

      throw new Error(
        'Error fetching filters'
      );
    }
  }

  /**
   * Devuelve filtros disponibles para una marca concreta.
   */
  static async getFiltersByBrand(
    brand
  ) {
    const filterableProduct =
      this.getFilterableProductClause();

    if (
      this.isExcludedBrandCode(
        brand
      )
    ) {
      return {
        collections: [],
        fabricTypes: [],
        fabricPatterns: [],
        martindaleValues: [],
      };
    }

    const brandExclusion =
      this.getPublicCatalogClause();

    try {
      const {
        rows: collections
      } =
        await pool.query(
          `
            SELECT DISTINCT
              TRIM(
                coleccion
              ) AS coleccion

            FROM productos

            WHERE
              codmarca = $1

              AND
              coleccion IS NOT NULL

              AND
              TRIM(
                coleccion
              ) <> ''

              AND
              ${filterableProduct}

              AND
              ${brandExclusion}
          `,
          [
            brand
          ]
        );

      const {
        rows: fabricTypes
      } =
        await pool.query(
          `
            SELECT DISTINCT
              TRIM(
                tipo
              ) AS tipo

            FROM productos

            WHERE
              codmarca = $1

              AND
              tipo IS NOT NULL

              AND
              TRIM(
                tipo
              ) <> ''

              AND
              ${filterableProduct}

              AND
              ${brandExclusion}
          `,
          [
            brand
          ]
        );

      const {
        rows: fabricPatterns
      } =
        await pool.query(
          `
            SELECT DISTINCT
              TRIM(
                estilo
              ) AS estilo

            FROM productos

            WHERE
              codmarca = $1

              AND
              estilo IS NOT NULL

              AND
              TRIM(
                estilo
              ) <> ''

              AND
              ${filterableProduct}

              AND
              ${brandExclusion}
          `,
          [
            brand
          ]
        );

      const {
        rows: martindale
      } =
        await pool.query(
          `
            SELECT DISTINCT
              martindale

            FROM productos

            WHERE
              codmarca = $1

              AND
              martindale IS NOT NULL

              AND
              ${filterableProduct}

              AND
              ${brandExclusion}
          `,
          [
            brand
          ]
        );

      return {
        collections:
          collections
            .map(
              row =>
                row.coleccion
            )
            .filter(Boolean),

        fabricTypes:
          fabricTypes
            .map(
              row =>
                row.tipo
            )
            .filter(Boolean),

        fabricPatterns:
          fabricPatterns
            .map(
              row =>
                row.estilo
            )
            .filter(Boolean),

        martindaleValues:
          martindale
            .map(
              row =>
                Number(
                  row.martindale
                )
            )
            .filter(
              Number.isFinite
            ),
      };
    } catch (
    error
    ) {
      console.error(
        'Error fetching filters by brand:',
        error
      );

      throw new Error(
        'Error fetching filters by brand'
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 5) MUTACIONES
  // ---------------------------------------------------------------------------

  static async create({
    input,
    res
  }) {
    const {
      CodProdu,
      DesProdu,
      CodFamil,
      Comentario,
      UrlImagen
    } =
      input;

    const {
      rows
    } =
      await pool.query(
        `
          INSERT INTO productos (
            "codprodu",
            "desprodu",
            "codfamil",
            "comentario",
            "urlimagen"
          )
          VALUES (
            $1,
            $2,
            $3,
            $4,
            $5
          )
          RETURNING *;
        `,
        [
          CodProdu,
          DesProdu,
          CodFamil,
          Comentario,
          UrlImagen
        ]
      );

    if (
      res?.cache
    ) {
      await res.cache.flushAll();
    }

    return rows[0];
  }

  static async update({
    id,
    input,
    res
  }) {
    const fields =
      Object.keys(
        input
      )
        .map(
          (
            key,
            index
          ) =>
            `${pg.escapeIdentifier(key)} = $${index + 2}`
        )
        .join(', ');

    const values =
      Object.values(
        input
      );

    const {
      rows
    } =
      await pool.query(
        `
          UPDATE productos
          SET ${fields}
          WHERE "codprodu" = $1
          RETURNING *;
        `,
        [
          id,
          ...values
        ]
      );

    if (
      res?.cache
    ) {
      await res.cache.del?.(
        `product:${id}`
      );

      await res.cache.flushAll();
    }

    return rows[0];
  }

  static async delete({
    id,
    res
  }) {
    const {
      rows
    } =
      await pool.query(
        `
          DELETE FROM productos
          WHERE "codprodu" = $1
          RETURNING *;
        `,
        [
          id
        ]
      );

    if (
      res?.cache
    ) {
      await res.cache.del?.(
        `product:${id}`
      );

      await res.cache.flushAll();
    }

    return rows[0];
  }
}