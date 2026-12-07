const request = require('supertest');

jest.mock('../database', () => ({
    query: jest.fn(),
}));

const db = require('../database');
const app = require('../server');
afterEach(() => jest.resetAllMocks());

//Tests for all document queries.

describe('GET /api/getAncestorDocuments/:ancestor_id', () => {
    it('Fetch Ancestors documents', async () => {
        const rows = [
            { info_id: 9, filepath: "https://genpa.org/wp-content/uploads/publications/pennsylvania-genealogical-magazine/PGM_Vol50_No1_Bauernfreund.pdf", filename: "Test", ancestor_id: 23, date_added: "2026-10-06 16:26:15.791979", image_path: "src/assets/Test.png" }
        ];

        db.query.mockResolvedValue({ rows });

        const response = await request(app).get('/api/getAncestorDocuments/23');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual(rows);
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('WHERE ancestor_id = $1'), ['23']);
    });

    it('Returns empty array when the ancestor has no documents', async () => {
        db.query.mockResolvedValue({ rows: [] });

        const response = await request(app).get('/api/getAncestorDocuments/999');
        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual([]);
    })

    it('Returns 500 if client fails to fetch documents', async () => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).get('/api/getAncestorDocuments/999');

        expect(response.statusCode).toBe(500);
    })
});

describe('POST /api/editDocument', () => {

    it('Returns 200 if document is edited', async () => {

        db.query.mockResolvedValueOnce({rowCount: 1, rows: []}).mockResolvedValueOnce({rowCount: 1, rows: []});
        
        const response = await request(app).post('/api/editDocument').send({
            filename: "ASD",
            filepath: "C:/Cabin",
            ancestor_id: 23,
            info_id: 9
        });

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: 'Document edited'})
    
        expect(db.query).toHaveBeenCalledTimes(2);
        expect(db.query).toHaveBeenLastCalledWith(expect.stringContaining('UPDATE ancestor_info'), ["ASD", "C:/Cabin", 23, 9])
    
    });

    it('Returns 400 if ancestor_id is missing', async () => {
        const response = await request(app).post('/api/editDocument').send({
            filename: "ASD",
            filepath: "C:/Cabin",
            info_id: "9",
        });

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({
            error: "Missing ancestor_id",
            field: "ancestor_id"
        });
    });

    it('Returns 400 if info_id is missing', async () => {
        const response = await request(app).post('/api/editDocument').send({
            filename: "ASD",
            filepath: "C:/Cabin",
            ancestor_id: 23
        });

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({
            error: "Missing info_id",
            field: "info_id"
        });
    })

    it('Returns 400 if ancestor_id does not exist', async () => {

        db.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });

        const response = await request(app).post('/api/editDocument').send({
            filename: "ASD",
            filepath: "C:/Cabin",
            ancestor_id: "999",
            info_id: "9",
        });

        expect(response.statusCode).toBe(400);
        expect(response.body).toEqual({
            error: "ancestor_id 999 does not exist",
            field: "ancestor_id"
        });
    });

    it('Returns 404 if info_id does not exist', async () => {

        db.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ '?column?': 1 }] }).mockResolvedValueOnce({ rowCount: 0, rows: [] });

        const response = await request(app).post('/api/editDocument').send({
            filename: "ASD",
            filepath: "C:/Cabin",
            ancestor_id: "23",
            info_id: "999",
        });

        expect(response.statusCode).toBe(404);
        expect(response.body).toEqual({
            error: "No document found with info_id 999",
            field: "info_id"
        });
    });
});

describe('GET /api/getDocuments', () => {
    const rows = [
        { info_id: 9, filepath: "https://genpa.org/wp-content/uploads/publications/pennsylvania-genealogical-magazine/PGM_Vol50_No1_Bauernfreund.pdf", filename: "Test", ancestor_id: 23, date_added: "2026-10-06 16:26:15.791979", image_path: "src/assets/Test.png" }
    ];

    it('Returns 200 if documents are found', async () => {
        db.query.mockResolvedValue({rows});

        const response = await request(app).get('/api/getDocuments');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual(rows);
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('SELECT * FROM ancestor_info'));
    });

    it('Returns 200 and message if no documents exist', async () => {
        db.query.mockResolvedValue({ rowCount: 0, rows: []});

        const response = await request(app).get('/api/getDocuments');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({body: "No documents found"});
    });

    it('Returns 500 if client fails to fetch documents', async () => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).get('/api/getDocuments');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({error: 'Internal Server Error'});
    })
});

describe('POST /api/addDocument', () => {
    it('Returns 200 if document is succesfully added', async () => {
        db.query.mockResolvedValue({rowCount: 0});
        const response = await request(app).post('/api/addDocument').send({
            filepath: 'C:/Cabin',
            filename: 'TestingFile',
            ancestor_id: 23
        });
        
        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({message: 'Document Added'});
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO ancestor_info'), ['C:/Cabin', 'TestingFile', 23]);
    })

    it('Returns 500 if client fails to add document', async () => {        
        db.query.mockRejectedValue(new Error('DB error'))

        const response = await request(app).post('/api/addDocument').send({
            filepath: 'ASD',
            filename: 'testfile',
            ancestor_id: 23
        });
        
        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({error: 'Internal Server Error'});
    })
})

describe('DELETE /api/deleteDocument/:info_id', () => {
    it('Returns 200 if Document is deleted succesfully', async () => {
        db.query.mockResolvedValue({rowCount: 0});

        const response = await request(app).delete('/api/deleteDocument/9').send({
            info_id: 9
        })

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({message: 'Document Deleted'});
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM ancestor_info WHERE info_id = $1'), ["9"]);
    })

    it('Returns 500 if client fails to delete document', async () => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).delete('/api/deleteDocument/9').send({
            info_id: null
        })
        
        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({error: 'Internal Server Error'});
    })
});