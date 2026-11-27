import z from 'zod';

const integerFromJson = z.preprocess((value) => {
    if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
    if (typeof value === 'string' && /^-?\d{1,19}$/.test(value)) return BigInt(value);
    return value;
}, z.bigint().min(-9223372036854775808n).max(9223372036854775807n));

const imagenSchema = z.object({
    empresa: z.string({
        error: (issue) => issue.input === undefined ? 'Empresa is required.' : 'Empresa must be a string.'
    }).max(10, 'Empresa cannot be longer than 10 characters'),
    ejercicio: z.string({
        error: (issue) => issue.input === undefined ? 'Ejercicio is required.' : 'Ejercicio must be a string.'
    }).max(10, 'Ejercicio cannot be longer than 10 characters'),
    codprodu: z.string({
        error: (issue) => issue.input === undefined ? 'CodProdu is required.' : 'CodProdu must be a string.'
    }).max(50, 'CodProdu cannot be longer than 50 characters'),
    linea: z.number({
        error: (issue) => issue.input === undefined ? 'Linea is required.' : 'Linea must be a number.'
    }).int('Linea must be an integer'),
    descripcion: z.string({
        error: (issue) => issue.input === undefined ? 'Descripcion is required.' : 'Descripcion must be a string.'
    }),
    codclaarchivo: z.string({
        error: (issue) => issue.input === undefined ? 'CodClaArchivo is required.' : 'CodClaArchivo must be a string.'
    }).max(50, 'CodClaArchivo cannot be longer than 50 characters').default('default_value'),
    ficadjunto: z.string({
        error: (issue) => issue.input === undefined ? 'FicAdjunto is required.' : 'FicAdjunto must be a string.'
    }),
    tipdocasociado: z.string({
        error: (issue) => issue.input === undefined ? 'TipDocAsociado is required.' : 'TipDocAsociado must be a string.'
    }).max(50, 'TipDocAsociado cannot be longer than 50 characters'),
    fecalta: integerFromJson,
    ultfeccompra: integerFromJson,
    ultfecventa: integerFromJson,
    ultfecactprc: integerFromJson
});

export function validateImagen(input) {
    return imagenSchema.safeParse(input);
}

export function validatePartialImagen(input) {
    return imagenSchema.partial().extend({
        codclaarchivo: imagenSchema.shape.codclaarchivo.removeDefault().optional(),
    }).safeParse(input);
}
