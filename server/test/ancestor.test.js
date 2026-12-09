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
        expect(response.body).toEqual({ message: 'Edited Ancestor Successfully'});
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
