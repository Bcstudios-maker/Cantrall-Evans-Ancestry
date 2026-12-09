const request = require('supertest');

jest.mock('../database', () => ({
    query: jest.fn(),
    connect: jest.fn()
}));

const db = require('../database');
const app = require('../server');
afterEach(() => jest.resetAllMocks());

describe('POST /api/addAncestor', () => {
    let mockClient;

    const makeBody = (overrides = {}, remove = []) => {
        const body = {
            tree_id: 1,
            firstName: 'ASD',
            lastName: 'ASD',
            dob: '2004-02-02',
            dod: '2006-02-01',
            imageLink: null,
            gender: 'm',
            relationType: 'parent',
            ancestor: { ancestor_id: 23 },
            ...overrides
        };
        remove.forEach(key => delete body[key]);
        return body;
    };

    beforeEach(() => {
        mockClient = { query: jest.fn(), release: jest.fn() };
        db.connect.mockResolvedValue(mockClient);

        mockClient.query.mockImplementation(async (sql) => {
            if (typeof sql === 'string' && sql.includes('INSERT INTO ancestors')) {
                return { rowCount: 1, rows: [{ ancestor_id: 100 }] };
            }
            return { rowCount: 1, rows: [] };
        });
    });

    afterEach(() => jest.resetAllMocks());

    it('Returns 200 and message if ancestor is successfully added', async () => {
        const response = await request(app).post('/api/addAncestor').send(makeBody());

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: 'Added Ancestor' });

        const sqls = mockClient.query.mock.calls.map(c => c[0]);
        expect(sqls[0]).toBe('BEGIN');
        expect(sqls).toContain('COMMIT');
        expect(sqls).not.toContain('ROLLBACK');
        expect(mockClient.release).toHaveBeenCalledTimes(1);
    });


    it('Returns 400 if missing tree_id', async () => {
        const response = await request(app).post('/api/addAncestor').send(makeBody({}, ['tree_id']));

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({ error: 'Missing Tree ID', field: 'tree_id' });
    });

    it('Returns 400 if missing required fields', async () => {
        const response = await request(app).post('/api/addAncestor').send(makeBody({}, ['firstName']));

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({ error: 'Missing required fields' });
    });

    it('Returns 400 if missing relation_type', async () => {
        const response = await request(app).post('/api/addAncestor').send(makeBody({}, ['relationType']));

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({ error: 'Missing required field', field: 'relation_type' });
    });

    it('Returns 500 if db fails to add ancestor', async () => {

        mockClient.query.mockImplementation(async (sql) => {
            if (typeof sql === 'string' && sql.includes('INSERT INTO ancestors')) {
                throw new Error('DB Error');
            }
            return { rowCount: 1, rows: [] }; // BEGIN and ROLLBACK succeed
        });

        const response = await request(app).post('/api/addAncestor').send(makeBody());
        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    });

});

describe('DELETE /api/deleteAncestor/:ancestor-id', () => {

    it('Returns 200 and message if ancestor is successfully deleted', async () => {
        const response = await request(app).delete('/api/deleteAncestor/23');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: 'Successfully Deleted Ancestor' });
        expect(db.query).toHaveBeenCalledTimes(3);
    });

    it('Returns 500 if db fails to delete', async () => {
        db.query.mockRejectedValue(new Error('DB Error'));

        const response = await request(app).delete('/api/deleteAncestor/23');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    });

});

describe('POST /api/editAncestor/:ancestor_id', () => {

    it('Returns 200 and message if ancestor is succesfully added', async () => {
        const response = await request(app).post('/api/editAncestor/23').send({
            imageLink: null,
            firstName: 'ASD',
            lastName: 'ASD',
            dob: '2004-01-01',
            dod: null
        });

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: 'Edited Ancestor Successfully' });
        expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('Returns 500 if fails to add ancestor', async () => {
        db.query.mockRejectedValue(new Error('DB Error'));

        const response = await request(app).post('/api/editAncestor/23').send({
            imageLink: null,
            firstName: 'ASD',
            lastName: 'ASD',
            dob: '2004-01-01',
            dod: null
        });

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    });

});

describe('GET /api/GetLocalAncestors/:ancestor_id', () => {

    const ancestors = [
        {
            ancestor_id: 23,
            first_name: 'Benjamin',
            last_name: 'Cantrall',
            date_of_birth: '2004-05-23',
            date_of_death: null,
            ancestor_image: null,
            gender: 'm'
        },
        {
            ancestor_id: 99,
            first_name: 'James Robert',
            last_name: 'Cantrall',
            date_of_birth: '2026-09-21',
            date_of_death: null,
            date_of_death: null,
            gender: 'm'
        }
    ];
    const relationships = [
        {
            relationship_id: 196,
            ancestor_id: 23,
            relationship_id: 99,
            relation_type: 'child'
        }
    ];

    it('Returns 200 if local ancestors and relationships are found', async () => {
        db.query.mockResolvedValueOnce({ rowCount: relationships.length, rows: relationships }).mockResolvedValueOnce({ rowCount: ancestors.length, rows: ancestors });

        const response = await request(app).get('/api/GetLocalAncestors/23');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ relationships, ancestors });
        expect(db.query).toHaveBeenCalledTimes(2);
    });

    it('Returns 404 if no relationships are found.', async () => {
        db.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

        const response = await request(app).get('/api/getLocalAncestors/23');
        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({ error: 'No Local Ancestor Relationships Found' });
    });

    it('Returns 404 if no local ancestors are found.', async () => {
        db.query.mockResolvedValueOnce({ rowCount: relationships.length, rows: relationships }).mockResolvedValueOnce({ rowCount: 0, rows: [] });

        const response = await request(app).get('/api/getLocalAncestors/23');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({ error: 'No Local Ancestors Found' });
    });


    it('Returns 500 if server fails to fetch local ancestors', async () => {
        db.query.mockRejectedValue(new Error('DB Error'));

        const response = await request(app).get('/api/GetLocalAncestors/23');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    });

});

describe('GET /api/GetAncestorBiography/:ancestor_id', () => {
    const biography = { ancestor_bio: 'Benjamin Cantrall was born on May 23, 2004. Under auspicious star sign.' };
    it('Returns 200 and ancestors biography', async () => {
        db.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ ancestor_id: 23 }] }).mockResolvedValueOnce({ rowCount: 1, rows: [biography] });

        const response = await request(app).get('/api/GetAncestorBiography/23');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ biography: biography.ancestor_bio });
        expect(db.query).toHaveBeenCalledTimes(2);

    });

    it(`Returns 400 if ancestor_id cannot be resolved to an integer`, async () => {

        const response = await request(app).get('/api/GetAncestorBiography/a');

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({ error: 'Missing ancestor_id', field: 'ancestor_id' });

    });

    it('Returns 404 if no ancestor with that ancestor_id exists', async () => {

        db.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

        const response = await request(app).get('/api/GetAncestorBiography/999');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({ error: 'Ancestor 999 does not exist', field: 'ancestor_id' });
    });

    it('Returns 500 when server error', async () => {
        db.query.mockRejectedValue(new Error('DB Error'));

        const response = await request(app).get('/api/GetAncestorBiography/123');
        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });

    });

});

describe('POST /api/InsertAncestorBiography', () => {
    const rows =
    {
        ancestor_id: 23,
        ancestor_bio: 'Benjamin Cantrall was born on May 23, 2004. Under auspicious star sign.'
    };

    it('Returns 200 when ancestor biography inserted succesfully', async () => {
        db.query.mockResolvedValueOnce({rowCount: 1, rows: [{ancestor_id: 23}]}).mockResolvedValueOnce({ rowCount: rows.length, rows: [rows] });

        const response = await request(app).post('/api/InsertAncestorBiography').send({ ancestor_id: rows.ancestor_id, ancestor_bio: rows.ancestor_bio });

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({message: 'Successfully Inserted Biography'});

    });

    it('Returns 404 when no ancestor with entered ancestor_id exists', async () => {

        db.query.mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).post('/api/InsertAncestorBiography').send({ ancestor_id: '999', ancestor_bio: rows.ancestor_bio});
        
        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({error: 'No Ancestor with ID: 999 Found', field: 'ancestor_id'});

    });

    it('Returns 400 when no ancestor_id was entered', async () => { 
   
        db.query.mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).post('/api/InsertAncestorBiography').send({ ancestor_id: null, ancestor_bio: rows.ancestor_bio});

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({error: 'No Ancestor ID Entered', field: 'ancestor_id'});

    });

    it('Returns 400 when no ancestor_bio was entered', async () => { 
           
        db.query.mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).post('/api/InsertAncestorBiography').send({ ancestor_id: null, ancestor_bio: rows.ancestor_bio});

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({error: 'No Ancestor ID Entered', field: 'ancestor_id'});

    });
    it('Returns 500 when server fails to insert ancestor biography', async () => {

        db.query.mockRejectedValue(new Error('DB Error'));

        const response = await request(app).post('/api/InsertAncestorBiography').send({ ancestor_id: rows.ancestor_id, ancestor_bio: rows.ancestor_bio});

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({error: 'Internal Server Error'});

    });

});