const request = require('supertest');

jest.mock('../database', () => ({
    query: jest.fn(),
}));

const db = require('../database');
const app = require('../server');


afterEach(() => jest.resetAllMocks());

describe('GET /api/getTrees', () => {
    it('Returns 404 if no trees are found', async () => {
        db.query.mockResolvedValueOnce({rowCount: 0, rows: []});

        const response = await request(app).get('/api/getTrees');

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({error: 'No Ancestor Trees Found'});
    });

    it('Returns 200 and rows if ancestor trees are found', async () => {
        const rows = [{tree_id: 0, family_name: 'Cantrall'}];

        db.query.mockResolvedValueOnce({rows});

        const response = await request(app).get('/api/getTrees');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual(rows);
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('select * from trees'));
    });

    it('Returns 500 if Internal Server Error', async () => {
        db.query.mockResolvedValueOnce(new Error('DB Error'));

        const response = await request(app).get('/api/getTrees');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({error: 'Internal Server Error'});
    });
});

