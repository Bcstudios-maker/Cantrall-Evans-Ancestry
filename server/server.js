require('dotenv').config();
const express = require("express");
const cors = require("cors");
const pool = require("./database");
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

app.use(express.json());
app.use(cors());

const PORT = process.env.PORT

/**
 * All Specific Ancestor Queries (Being queries that are done to add, edit, retrieve, or delete one ancestor rather than look at a whole tree.)
 */

app.post('/api/addAncestor', async (req, res) => {

    const { tree_id, firstName, lastName, dob, dod, imageLink, gender, relationType, ancestor } = req.body;


    if (!tree_id) {
        return res.status(400).json({ error: 'Missing Tree ID', field: 'tree_id' });
    }
    if (!firstName || !lastName || !gender) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!relationType) {
        return res.status(400).json({ error: 'Missing required field', field: 'relation_type' });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const ancestorResult = await client.query(`INSERT INTO ancestors (first_name, last_name, date_of_birth, date_of_death, ancestor_image, gender) VALUES ($1, $2, $3, $4, $5, $6) RETURNING ancestor_id`, [firstName, lastName, dob, dod, imageLink, gender]);

        const newAncestorId = ancestorResult.rows[0].ancestor_id;

        // pcr : parent -> child relationship
        // cpr : child -> parent relationship
        // ssr : spouse -> spouse relationship

        switch (relationType) {
            case "parent":
                const pcr1 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [newAncestorId, ancestor.ancestor_id, relationType]);
                const cpr2 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [ancestor.ancestor_id, newAncestorId, 'child']);
                break;
            case "child":
                if (ancestor.spouse) {
                    try {
                        const pcr1 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [ancestor.ancestor_id, newAncestorId, 'parent']);
                        const pcr2 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [ancestor.spouse.ancestor_id, newAncestorId, 'parent']);
                        const cpr1 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [newAncestorId, ancestor.ancestor_id, relationType]);
                        const cpr2 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [newAncestorId, ancestor.spouse.ancestor_id, relationType]);
                    } catch (err) {
                        return res.status(400).json({ message: 'Could not create parent <-> child relationships ' + err.message });
                    }
                } else {
                    return res.status(400).json({ message: 'Immaculate conception is only possible for God.' });
                }
                break;
            case "spouse":
                const ssr1 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [newAncestorId, ancestor.ancestor_id, relationType]);
                const ssr2 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3)`, [ancestor.ancestor_id, newAncestorId, relationType]);

                if (ancestor.children) {

                    const children = await client.query(`
                        select distinct a.first_name, a.last_name, a.date_of_birth, a.date_of_death, a.gender, r.ancestor_id, r.relation_id, r.relation_type
                        from ancestors as a, relationships AS r
                        where (a.ancestor_id = $1 AND r.ancestor_id = $1) AND r.relation_type = 'parent' 
                    `, [ancestor.ancestor_id]);

                    const result = children.rows;

                    try {
                        result.forEach(async (child) => {
                            const pcr1 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3) RETURNING *`, [newAncestorId, child.relation_id, 'parent']);
                            const cpr1 = await client.query(`INSERT INTO relationships (ancestor_id, relation_id, relation_type) VALUES ($1, $2, $3) RETURNING *`, [child.relation_id, newAncestorId, 'child']);
                        });
                    } catch (err) {
                        return res.status(400).json({ message: 'Unable to make parent <-> child relationship for new spouse.' });
                    }

                }
                break;
            default:
                break;
        }

        //No matter what a new ancestor will be added to a tree.
        await client.query(`INSERT INTO tree_members (tree_id, ancestor_id) VALUES ($1, $2)`, [tree_id, newAncestorId]);

        await client.query(`COMMIT`);
        console.log('addAncestor body: ' + req.body);
        return res.status(200).json({ message: 'Added Ancestor' });
    } catch (err) {
        await client.query(`ROLLBACK`);
        return res.status(500).json({ error: 'Internal Server Error' });
    } finally {
        client.release();
    }
});

app.delete('/api/deleteAncestor/:ancestor_id', async (req, res) => {
    const { ancestor_id } = req.params;
    try {
        await pool.query(`DELETE FROM tree_members WHERE ancestor_id = $1`, [ancestor_id]);
        await pool.query(`DELETE FROM relationships WHERE ancestor_id = $1 OR relation_id = $1`, [ancestor_id]);
        await pool.query(`DELETE FROM ancestors WHERE ancestor_id = $1 `, [ancestor_id]);

        res.status(200).json({ message: 'Successfully Deleted Ancestor' });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.post('/api/editAncestor/:ancestor_id', async (req, res) => {


    const { ancestor_id } = req.params;

    const { imageLink, firstName, lastName, dob, dod } = req.body;

    try {
        const result = await pool.query(`UPDATE ancestors SET first_name = $1, last_name = $2, date_of_birth = $3, date_of_death = $4, ancestor_image = $5 WHERE ancestor_id = $6`, [firstName, lastName, dob, dod, imageLink, ancestor_id]);
        res.status(200).json({ message: 'Edited Ancestor Successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
})

app.get("/api/GetLocalAncestors/:ancestor_id", async (req, res) => {
    const { ancestor_id } = req.params;

    try {
        const relationshipResult = await pool.query(`SELECT * from relationships where ancestor_id = $1`, [ancestor_id]);

        if (relationshipResult.rowCount === 0 || relationshipResult.rows === 0) {
            return res.status(404).json({ error: 'No Local Ancestor Relationships Found' });
        }

        const ancestors = await pool.query(`SELECT * from ancestors`);

        if (ancestors.rowCount === 0 || ancestors.rows === 0) {
            return res.status(404).json({ error: 'No Local Ancestors Found' });
        }

        res.json({ ancestors: ancestors.rows, relationships: relationshipResult.rows });
    } catch (err) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.get("/api/GetAncestorBiography/:ancestor_id", async (req, res) => {
    const { ancestor_id } = req.params;

    if (!Number.isInteger(Number(ancestor_id))) {
        console.log(ancestor_id);
        return res.status(400).json({ error: 'Missing ancestor_id', field: 'ancestor_id' });
    }

    try {

        const ancestorid = await pool.query(`SELECT ancestor_id FROM ancestors WHERE ancestor_id = $1`, [ancestor_id]);

        if (ancestorid.rowCount === 0 || ancestorid.rows.length === 0) {
            return res.status(404).json({ error: `Ancestor ${ancestor_id} does not exist`, field: 'ancestor_id' });
        }

        const ancestorBiography = await pool.query(`SELECT ancestor_bio FROM ancestor_biographies WHERE ancestor_id = $1`, [ancestor_id]);

        res.status(200).json({ biography: ancestorBiography.rows[0].ancestor_bio });
    } catch (err) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.post("/api/InsertAncestorBiography", async (req, res) => {
    const { ancestor_id, ancestor_bio } = req.body;

    if (ancestor_id === null || ancestor_id === '' || ancestor_id.length === 0 || ancestor_id === undefined) {
        return res.status(400).json({ error: 'No Ancestor ID Entered', field: 'ancestor_id' });
    }

    if (ancestor_bio === null || ancestor_bio === '' || ancestor_bio.length === 0 || ancestor_bio === undefined) {
        return res.status(400).json({ error: 'No Ancestor Biography Entered', field: 'ancestor_bio' });
    }
    try {
        const ancestorId = await pool.query('SELECT ancestor_id FROM ancestors WHERE ancestor_id = $1', [ancestor_id]);

        if (ancestorId.rowCount === 0 || ancestorId.rows.length === 0) {
            return res.status(404).json({ error: `No Ancestor with ID: ${ancestor_id} Found`, field: 'ancestor_id' });
        }

        const result = await pool.query(`INSERT INTO ancestor_biographies (ancestor_id, ancestor_bio) VALUES ($1, $2) ON CONFLICT (ancestor_id) DO UPDATE SET ancestor_bio = EXCLUDED.ancestor_bio RETURNING *`, [ancestor_id, ancestor_bio]);

        return res.status(200).json({ message: 'Successfully Inserted Biography' });
    } catch (err) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});


/*

All Tree Queries

*/

app.get('/api/getTrees', async (req, res) => {
    try {
        const result = await pool.query(`select * from trees`);

        if (result.rows.length === 0 || result.rowCount === 0) {
            return res.status(404).json({ error: 'No Ancestor Trees Found' });
        }

        res.json(result.rows);

        res.status(200).json({ body: 'Sucessfully retrieved trees' });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }

});

app.get('/api/getAncestorsInTree/:tree_id', async (req, res) => {
    const { tree_id } = req.params;
    try {
        const ancestors = await pool.query(
            `
            SELECT * 
            FROM ancestors AS a
            JOIN tree_members AS tm ON a.ancestor_id = tm.ancestor_id
            WHERE tm.tree_id = $1
            `
            , [tree_id]);

        if (ancestors.rowCount === 0 || ancestors.rows.length === 0) {
            return res.status(404).json({ error: 'No Ancestors Found' });
        }
        const relationships = await pool.query(
            `
            SELECT * 
            FROM relationships AS r
            JOIN tree_members AS tm ON r.ancestor_id = tm.ancestor_id
            WHERE tm.tree_id = $1
            `
            , [tree_id]);

        if (relationships.rowCount === 0 || ancestors.rows.length === 0) {
            return res.status(404).json({ error: 'No Relationships Found' });
        }

        res.status(200).json({ ancestors: ancestors.rows, relationships: relationships.rows });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.get("/api/getRelationships", async (req, res) => {
    try {
        const ancestors = await pool.query(
            `
            SELECT a.*
            FROM ancestors AS a

            `
        );

        if (ancestors.rowCount === 0 || ancestors.rows.length === 0) {
            return res.status(404).json({ error: 'No Ancestors Found' });
        }

        const relationships = await pool.query(
            `
            SELECT r.*
            FROM relationships AS r

            `
        );

        if (relationships.rowCount === 0 || relationships.rows.length === 0) {
            return res.status(404).json({ error: 'No Relationships Found' });
        }

        res.status(200).json({ ancestors: ancestors.rows, relationships: relationships.rows });

    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 *  All User queries
 */

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Username not found' });
        }

        const user = result.rows[0];
        const isValid = await bcrypt.compare(password, user.password);


        if (!isValid) {
            return res.status(401).json({ error: 'Password is Invalid' });
        }

        const token = jwt.sign({ id: user.user_id }, "temporary-secret", { expiresIn: '1h' });
        res.json({ token, user: { id: user.user_id, username: user.username, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.post('/api/addUser', async (req, res) => {
    const { username, password, role } = req.body;

    if (username === null || username === '' || username === undefined) {
        return res.status(401).json({ error: 'Must enter Username to create User.', field: 'username' });
    }

    if (password === null || password === '' || password === undefined) {
        return res.status(401).json({ error: 'Must enter Password to create User.', field: 'password' });
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const result = await pool.query('INSERT INTO users (username, password, role) VALUES ($1,$2,$3) RETURNING *', [username, hashedPassword, role]);
        res.status(200).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.delete('/api/deleteUser/:user_id', async (req, res) => {
    const { user_id } = req.params;

    try {
        const response = await pool.query('DELETE FROM users WHERE user_id = $1', [user_id]);
        res.status(200).json({ message: 'User deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.get('/api/getUsers', async (req, res) => {
    try {
        const response = await pool.query(`SELECT * FROM users`);
        res.json(response.rows);
        res.status(201).json({ message: 'Retrieved Users' });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});


/**
 * All Document queries.
 */

app.get("/api/getAncestorDocuments/:ancestor_id", async (req, res) => {
    const { ancestor_id } = req.params;
    try {
        const result = await pool.query(`SELECT * from information WHERE ancestor_id = $1`, [ancestor_id]);
        res.status(200).json(result.rows);
    } catch (err) {
        res.status(500).json({ body: err.message });
    }
});

app.post('/api/editDocument', async (req, res) => {
    const { filename, filepath, ancestor_id, info_id } = req.body;

    if (info_id === undefined || info_id === null || info_id === '') {
        return res.status(400).json({
            error: 'Missing info_id',
            field: 'info_id'
        });
    }

    if (ancestor_id === undefined || ancestor_id === null || ancestor_id === '') {
        return res.status(400).json({
            error: 'Missing ancestor_id',
            field: 'ancestor_id'
        });
    }

    try {
        const ancestorCheck = await pool.query('SELECT * FROM ancestors WHERE ancestor_id = $1', [ancestor_id]);

        if (ancestorCheck.rowCount === 0) {
            return res.status(400).json({ error: `ancestor_id ${ancestor_id} does not exist`, field: 'ancestor_id' });
        }
        const response = await pool.query('UPDATE ancestor_info SET filename = $1, filepath = $2, ancestor_id = $3 WHERE info_id = $4', [filename, filepath, ancestor_id, info_id]);

        if (response.rowCount === 0) {
            return res.status(404).json({
                error: `No document found with info_id ${info_id}`,
                field: 'info_id'
            });
        }

        res.status(200).json({ message: 'Document edited' });
    } catch (err) {
        return res.status(500).json({ error: 'Internal server error' });
    }
});

app.get("/api/getDocuments", async (req, res) => {
    try {
        const result = await pool.query(`SELECT * FROM ancestor_info`);

        if (result.rowCount === 0) {
            return res.status(200).json({ body: 'No documents found' });
        }
        res.status(200).json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});


app.post('/api/addDocument', async (req, res) => {
    const { filepath, filename, ancestor_id } = req.body;

    try {
        const response = await pool.query('INSERT INTO ancestor_info (filepath, filename, ancestor_id, date_added) VALUES ($1, $2, $3, NOW())', [filepath, filename, ancestor_id]);
        res.status(200).json({ message: 'Document Added' });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
})

app.delete('/api/deleteDocument/:info_id', async (req, res) => {
    const { info_id } = req.params;

    try {
        const response = await pool.query('DELETE FROM ancestor_info WHERE info_id = $1', [info_id]);
        res.status(200).json({ message: 'Document Deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/* 
Library Queries
*/

app.get('/api/getTopics/:permission_level', async (req, res) => {

    const { permission_level } = req.params;

    if (permission_level === '' || permission_level === null || permission_level.length === 0) {
        return res.status(400).json({ error: 'No Permission Level', field: 'permission_level' });
    }

    try {
        const result = await pool.query('SELECT topic_id, topic_name FROM topic WHERE permission_level <= $1', [permission_level]);

        res.status(200).json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
})

app.post('/api/getTopicInformation', async (req, res) => {

    const { topic_id, permission_level } = req.body;

    if (topic_id === '' || topic_id === null || topic_id.length === 0) {
        return res.status(400).json({ error: 'No Topic ID', field: 'topic_id' });
    }

    try {
        const result = await pool.query(`
            SELECT *
            FROM information AS i
            WHERE i.topic_id = $1
            AND permission_level <= $2
            ORDER BY filename ASC
        `, [topic_id, permission_level]);

       res.status(200).json(result.rows);
    } catch (err) {
        console.log(err.message);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
})

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Listening on port ${PORT}`);
    });
}
module.exports = app;
