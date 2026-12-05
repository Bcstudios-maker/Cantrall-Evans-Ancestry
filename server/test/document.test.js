const request = require('supertest');

jest.mock('../database', () => ({
    query: jest.fn(),
}));

const db = require('../database');
const app = require ('../server');
afterEach(() => jest.clearAllMocks());


describe('POST /api/editDocument', () => {
    it('Edit Ancestor Document', async () => {
        db.query.mockResolvedValue({ rowCount: 1, rows: []});
        const response = await request(app).post('/api/editDocument').send({
            filename: "ASD",
            filepath: "C:/ben",
            ancestor_id: "23",
            info_id: "9",
        });
        
        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: 'Document edited' });
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE ancestor_info'), ['ASD', 'C:/ben', '23', '9']);
    });



});

describe('GET /api/getAncestorDocuments/:ancestor_id', () => {
    it('Fetch Ancestors documents', async () => {
        const rows = [
            {info_id: 9,	filepath: "https://genpa.org/wp-content/uploads/publications/pennsylvania-genealogical-magazine/PGM_Vol50_No1_Bauernfreund.pdf", filename: "Test",	ancestor_id: 23, date_added: "2026-10-06 16:26:15.791979", image_path: "src/assets/Test.png"}
        ];

        db.query.mockResolvedValue({rows});

        const response = await request(app).get('/api/getAncestorDocuments/23');
        
        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual(rows);
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('WHERE ancestor_id = $1'), ['23']);
    });

    it('Returns empty array when the ancestor has no documents', async () => {
        db.query.mockResolvedValue({rows: []});

        const response = await request(app).get('/api/getAncestorDocuments/999');
        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual([]);
    })

    it('Returns 500 if client fails to fetch documents', async() => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).get('/api/getAncestorDocuments/999');

        expect(response.statusCode).toBe(500);
    })
});
