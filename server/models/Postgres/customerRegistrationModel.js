const registrationEmailColumns = {
    review: {
        pendingColumn: 'review_email_pending',
        claimedColumn: 'review_email_claimed_at',
        requestStatus: 'pending',
    },
    activation: {
        pendingColumn: 'activation_email_pending',
        claimedColumn: 'activation_email_claimed_at',
        requestStatus: 'approved',
    },
};

export class CustomerRegistrationModel {
    constructor({ pool }) {
        this.pool = pool;
    }

    async findRequestByEmail(email) {
        const normalizedEmail = this.normalizeEmail(email);

        const { rows } = await this.pool.query(
            `
        SELECT
          id,
          email,
          first_name,
          last_name,
          phone,
          mobile_phone,
          street_address,
          address_line_2,
          city,
          state_province,
          postcode,
          country,
          codclien,
          status,
          email_verified,
          email_verification_sent_at,
          email_verified_at,
          reviewed_at,
          reviewed_by,
          denial_reason,
          approved_account_id,
          created_at,
          updated_at
        FROM customer_registration_requests
        WHERE LOWER(email) = LOWER($1)
        LIMIT 1;
      `,
            [normalizedEmail]
        );

        return rows[0] ?? null;
    }

    async findAccountByEmail(email) {
        const normalizedEmail = this.normalizeEmail(email);

        const { rows } = await this.pool.query(
            `
        SELECT
          id,
          email,
          password_hash,
          status,
          is_active,
          email_verified,
          email_verification_token,
          email_verification_sent_at,
          email_verified_at,
          approved_at,
          approved_by,
          denied_at,
          denied_by,
          last_login_at,
          created_at,
          updated_at
        FROM customer_accounts
        WHERE LOWER(email) = LOWER($1)
        LIMIT 1;
      `,
            [normalizedEmail]
        );

        return rows[0] ?? null;
    }

    async createRequest({
        email,
        firstName,
        lastName,
        passwordHash,
        phone = null,
        mobilePhone = null,
        streetAddress = null,
        addressLine2 = null,
        city = null,
        stateProvince = null,
        postcode = null,
        country = null,
        codclien,
    }) {
        const normalizedEmail = this.normalizeEmail(email);
        const normalizedCodclien = this.normalizeCustomerCode(codclien);

        const client = await this.pool.connect();

        try {
            await client.query('BEGIN');
            await client.query('SELECT pg_advisory_xact_lock(hashtext($1), 31415)', [normalizedEmail]);
            const existing = await client.query(
                'SELECT 1 FROM customer_registration_requests WHERE LOWER(email) = $1 LIMIT 1',
                [normalizedEmail]
            );
            if (existing.rows.length) throw new Error('REQUEST_ALREADY_EXISTS');

            const { rows } = await client.query(
                `
            INSERT INTO customer_registration_requests (
              email,
              first_name,
              last_name,
              password_hash,
              phone,
              mobile_phone,
              street_address,
              address_line_2,
              city,
              state_province,
              postcode,
              country,
              codclien,
              status,
              email_verified,
              review_email_pending,
              created_at,
              updated_at
            )
            VALUES (
              $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
              'pending',
              FALSE,
              TRUE,
              NOW(),
              NOW()
            )
            RETURNING
              id,
              email,
              first_name,
              last_name,
              phone,
              mobile_phone,
              street_address,
              address_line_2,
              city,
              state_province,
              postcode,
              country,
              codclien,
              status,
              email_verified,
              reviewed_at,
              reviewed_by,
              denial_reason,
              approved_account_id,
              created_at,
              updated_at;
          `,
                [
                    normalizedEmail,
                    firstName?.trim(),
                    lastName?.trim(),
                    passwordHash,
                    this.cleanNullable(phone),
                    this.cleanNullable(mobilePhone),
                    this.cleanNullable(streetAddress),
                    this.cleanNullable(addressLine2),
                    this.cleanNullable(city),
                    this.cleanNullable(stateProvince),
                    this.cleanNullable(postcode),
                    this.cleanNullable(country),
                    normalizedCodclien,
                ]
            );

            await client.query('COMMIT');
            return rows[0];
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    async listRequests({ requestId = null, status = 'pending', limit = 50, offset = 0 } = {}) {
        const parsedLimit = Number(limit);
        const parsedOffset = Number(offset);

        const { rows } = await this.pool.query(
            `
        SELECT
          id,
          email,
          first_name,
          last_name,
          phone,
          mobile_phone,
          street_address,
          address_line_2,
          city,
          state_province,
          postcode,
          country,
          codclien,
          status,
          email_verified,
          email_verification_sent_at,
          email_verified_at,
          reviewed_at,
          reviewed_by,
          denial_reason,
          approved_account_id,
          review_email_pending,
          (activation_email_pending AND EXISTS (
            SELECT 1 FROM customer_accounts
            WHERE id = approved_account_id AND NOT email_verified
          )) AS activation_email_pending,
          created_at,
          updated_at
        FROM customer_registration_requests
        WHERE ($4::bigint IS NULL OR id = $4)
          AND ($1::text IS NULL OR status = $1)
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3;
      `,
            [status ?? null, parsedLimit, parsedOffset, requestId]
        );

        return rows;
    }

    async createApprovedAccountFromRequest({
        requestId,
        reviewedBy,
        verificationToken,
    }) {
        const client = await this.pool.connect();

        try {
            await client.query('BEGIN');

            const requestResult = await client.query(
                `
          SELECT
            id,
            email,
            password_hash,
            codclien,
            status
          FROM customer_registration_requests
          WHERE id = $1
          FOR UPDATE;
        `,
                [requestId]
            );

            const request = requestResult.rows[0];
            if (!request) {
                throw new Error('REQUEST_NOT_FOUND');
            }

            if (request.status !== 'pending') {
                throw new Error('REQUEST_NOT_PENDING');
            }

            const existingAccountResult = await client.query(
                `
          SELECT id
          FROM customer_accounts
          WHERE LOWER(email) = LOWER($1)
          LIMIT 1;
        `,
                [request.email]
            );

            if (existingAccountResult.rows[0]) {
                throw new Error('ACCOUNT_ALREADY_EXISTS');
            }

            const accountResult = await client.query(
                `
          INSERT INTO customer_accounts (
            email,
            password_hash,
            status,
            is_active,
            email_verified,
            email_verification_token,
            approved_at,
            approved_by,
            created_at,
            updated_at
          )
          VALUES (
            $1,
            $2,
            'approved',
            TRUE,
            FALSE,
            $4,
            NOW(),
            $3,
            NOW(),
            NOW()
          )
          RETURNING
            id,
            email,
            status,
            is_active,
            email_verified,
            approved_at,
            approved_by,
            created_at,
            updated_at;
        `,
                [request.email, request.password_hash, this.cleanNullable(reviewedBy), verificationToken]
            );

            const account = accountResult.rows[0];

            await client.query(
                `
          INSERT INTO customer_account_links (
            account_id,
            codclien,
            created_at
          )
          VALUES ($1, $2, NOW())
          ON CONFLICT (account_id, codclien) DO NOTHING;
        `,
                [account.id, request.codclien]
            );

            const updatedRequestResult = await client.query(
                `
          UPDATE customer_registration_requests
          SET
            status = 'approved',
            reviewed_at = NOW(),
            reviewed_by = $2,
            denial_reason = NULL,
            approved_account_id = $3,
            activation_email_pending = TRUE,
            updated_at = NOW()
          WHERE id = $1
          RETURNING
            id,
            email,
            first_name,
            last_name,
            phone,
            mobile_phone,
            street_address,
            address_line_2,
            city,
            state_province,
            postcode,
            country,
            codclien,
            status,
            email_verified,
            email_verification_sent_at,
            email_verified_at,
            reviewed_at,
            reviewed_by,
            denial_reason,
            approved_account_id,
            created_at,
            updated_at;
        `,
                [requestId, this.cleanNullable(reviewedBy), account.id]
            );

            await client.query('COMMIT');

            return {
                account,
                request: updatedRequestResult.rows[0],
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    async denyRequest({
        requestId,
        reviewedBy,
        denialReason = null,
    }) {
        const { rows } = await this.pool.query(
            `
        UPDATE customer_registration_requests
        SET
          status = 'denied',
          reviewed_at = NOW(),
          reviewed_by = $2,
          denial_reason = $3,
          updated_at = NOW()
        WHERE id = $1
          AND status = 'pending'
        RETURNING
          id,
          email,
          first_name,
          last_name,
          phone,
          mobile_phone,
          street_address,
          address_line_2,
          city,
          state_province,
          postcode,
          country,
          codclien,
          status,
          email_verified,
          email_verification_sent_at,
          email_verified_at,
          reviewed_at,
          reviewed_by,
          denial_reason,
          approved_account_id,
          created_at,
          updated_at;
      `,
            [requestId, this.cleanNullable(reviewedBy), this.cleanNullable(denialReason)]
        );

        return rows[0] ?? null;
    }

    async claimRegistrationEmail(requestId, kind) {
        const { pendingColumn, claimedColumn, requestStatus } = registrationEmailColumns[kind];
        const { rows } = await this.pool.query(
            `
        WITH claimed AS (
          UPDATE customer_registration_requests AS request
          SET ${claimedColumn} = clock_timestamp()
          WHERE request.id = $1
            AND request.status = $2
            AND request.${pendingColumn}
            AND (request.${claimedColumn} IS NULL
              OR request.${claimedColumn} < NOW() - INTERVAL '5 minutes')
            AND ($2 = 'pending' OR EXISTS (
              SELECT 1 FROM customer_accounts
              WHERE id = request.approved_account_id
                AND NOT email_verified AND email_verification_token IS NOT NULL
            ))
          RETURNING id, email, first_name, last_name, phone, mobile_phone,
            street_address, address_line_2, city, state_province, postcode,
            country, codclien, created_at, approved_account_id,
            ${claimedColumn}::text AS claim
        )
        SELECT claimed.*, account.email AS account_email, account.email_verification_token
        FROM claimed
        LEFT JOIN customer_accounts AS account ON account.id = claimed.approved_account_id;
      `,
            [requestId, requestStatus]
        );
        return rows[0] ?? null;
    }

    async finishRegistrationEmail({ requestId, kind, claim, sent }) {
        const { pendingColumn, claimedColumn, requestStatus } = registrationEmailColumns[kind];
        await this.pool.query(
            `
        WITH finished AS (
          UPDATE customer_registration_requests
          SET ${pendingColumn} = NOT $3::boolean, ${claimedColumn} = NULL
          WHERE id = $1 AND ${claimedColumn} = $2::timestamptz
          RETURNING approved_account_id
        )
        UPDATE customer_accounts
        SET email_verification_sent_at = NOW(), updated_at = NOW()
        WHERE $3 AND $4 = 'approved'
          AND id IN (SELECT approved_account_id FROM finished);
      `,
            [requestId, claim, sent, requestStatus]
        );
    }

    async verifyEmailByToken(token) {
        const { rows } = await this.pool.query(
            `
        UPDATE customer_accounts
        SET
          email_verified = TRUE,
          email_verified_at = NOW(),
          email_verification_token = NULL,
          updated_at = NOW()
        WHERE email_verification_token = $1
        RETURNING
          id,
          email,
          status,
          is_active,
          email_verified,
          email_verification_sent_at,
          email_verified_at,
          approved_at,
          approved_by,
          created_at,
          updated_at;
      `,
            [token]
        );

        return rows[0] ?? null;
    }

    normalizeEmail(email = '') {
        return String(email).trim().toLowerCase();
    }

    normalizeCustomerCode(codclien = '') {
        return String(codclien).trim().toUpperCase();
    }

    cleanNullable(value) {
        if (value === undefined || value === null) {
            return null;
        }

        const normalizedValue = String(value).trim();
        return normalizedValue.length ? normalizedValue : null;
    }
}