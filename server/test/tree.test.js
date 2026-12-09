const request = require('supertest');

jest.mock('../database', () => ({
    query: jest.fn(),
}));

const db = require('../database');
const app = require('../server');


afterEach(() => jest.resetAllMocks());

describe('GET /api/getTrees', () => {
    it('Returns 404 if no trees are found', async () => {
        db.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

        const response = await request(app).get('/api/getTrees');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({ error: 'No Ancestor Trees Found' });
    });

    it('Returns 200 and rows if ancestor trees are found', async () => {
        const rows = [{ tree_id: 0, family_name: 'Cantrall' }];

        db.query.mockResolvedValueOnce({ rows });

        const response = await request(app).get('/api/getTrees');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual(rows);
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('select * from trees'));
    });

    it('Returns 500 if Internal Server Error', async () => {
        db.query.mockResolvedValueOnce(new Error('DB Error'));

        const response = await request(app).get('/api/getTrees');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    });
});

describe('GET /api/getAncestorsInTree/:tree_id', () => {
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
        },
        {
            relationship_id: 195,
            ancestor_id: 99,
            relationship_id: 23,
            relation_type: 'parent'
        }
    ];

    it('Returns 200 and ancestors + relationships rows if ancestors in tree are sucesfully fetched', async () => {
        db.query.mockResolvedValueOnce({rowCount: ancestors.length, rows: ancestors}).mockResolvedValueOnce({rowCount: relationships.length, rows: relationships});
        
        const response = await request(app).get('/api/getAncestorsInTree/0');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ancestors, relationships});
        expect(db.query).toHaveBeenCalledTimes(2);
    });

    it('Returns 404 if no ancestors are found', async () => {

        db.query.mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).get('/api/getAncestorsInTree/0');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({error: 'No Ancestors Found'});

    });

    it('Returns 404 if no relationships are found', async () => {

        db.query.mockResolvedValueOnce({rowCount: ancestors.length, rows: ancestors}).mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).get('/api/getAncestorsInTree/0');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({error: 'No Relationships Found'});
        expect(db.query).toHaveBeenCalledTimes(2);

    });

    it('Returns 500 if there is an Internal Server Error', async () => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).get('/api/getAncestorsInTree/0');
        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({error: 'Internal Server Error'});
    });
});

describe('GET /api/getRelationships', () => {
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
        },
        {
            relationship_id: 195,
            ancestor_id: 99,
            relationship_id: 23,
            relation_type: 'parent'
        }
    ];

  
    it('Returns 200 and ancestors + relationships', async () => {
        db.query.mockResolvedValueOnce({rowCount: ancestors.length, rows: ancestors}).mockResolvedValueOnce({rowCount: relationships.length, rows: relationships});
    
        const response = await request(app).get('/api/getRelationships');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ancestors, relationships});
        expect(db.query).toHaveBeenCalledTimes(2);
    });

    it('Returns 404 if no ancestors are found', async () => {
        db.query.mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).get('/api/getRelationships');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({error: 'No Ancestors Found'});
    });

    it('Returns 404 if no relationships are found', async () => {
        db.query.mockResolvedValueOnce({rowCount: ancestors.length, rows: ancestors}).mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).get('/api/getRelationships');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({error: 'No Relationships Found'});
    });

    it('Returns 500 if server fails to fetch ancestors and relationships', async () => {
        db.query.mockRejectedValueOnce(new Error('DB Error'));

        const response = await request(app).get('/api/getRelationships');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    });
});