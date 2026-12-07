const request = require('supertest');

jest.mock('../database', () => ({
    query: jest.fn(),
}));

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

jest.mock('bcryptjs');
jest.mock('jsonwebtoken');

const db = require('../database');
const app = require('../server');



afterEach(() => jest.resetAllMocks());


describe('POST /api/auth/login', () => {
    it('Returns 401 if username is not found.', async () => {
        db.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });

        const response = await request(app).post('/api/auth/login').send({
            username: '91239578',
            password: 'Cabin1776'
        });
        expect(response.statusCode).toBe(401);
        expect(response.body).toEqual({ error: 'Username not found' });
    });

    it('Returns 401 if password is invalid.', async () => {
        db.query.mockResolvedValueOnce(({
            rowCount: 1,
            rows: [{ user_id: 10, username: 'Abufubab', password: 'hashed', role: 'admin' }]
        }));

        bcrypt.compare.mockResolvedValueOnce(false);

        const response = await request(app).post('/api/auth/login').send({
            username: 'Abufubab',
            password: 'wrong'
        });

        expect(response.statusCode).toBe(401);
        expect(response.body.error).toBe('Password is Invalid');
    });

    it('Returns 200 if user logs in successfully', async () => {
        db.query.mockResolvedValueOnce({
            rowCount: 1,
            rows: [{ user_id: 10, username: 'Abufubab', password: 'hashed', role: 'admin' }]
        });

        bcrypt.compare.mockResolvedValueOnce(true);
        jwt.sign.mockReturnValueOnce('authentic-login-token');

        const response = await request(app).post('/api/auth/login').send({
            username: 'Abufubab',
            password: 'Cabin1776'
        })

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({
            token: 'authentic-login-token',
            user: { id: 10, username: 'Abufubab', role: 'admin' }
        });
        expect(bcrypt.compare).toHaveBeenCalledWith('Cabin1776', 'hashed');
    });

    it('Returns 500 if client fails to fetch', async () => {
        db.query.mockRejectedValue(new Error('DB Error'));

        const response = await request(app).post('/api/auth/login').send({
            username: undefined,
            password: undefined
        });

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    })

});

describe('POST /api/addUser', () => {
    it('Returns 200 if a user is successfully added.', async () => {

        bcrypt.genSalt.mockResolvedValueOnce('fake-salt');
        bcrypt.hash.mockResolvedValueOnce('hashed-password');

        db.query.mockResolvedValueOnce({
            rowCount: 1, rows: [{
                username: 'TestUser',
                role: 'admin'
            }]
        });

        const response = await request(app).post('/api/addUser').send({
            username: 'TestUser',
            password: 'TestPassword',
            role: 'admin'
        });


        expect(response.statusCode).toBe(200);
        expect(bcrypt.hash).toHaveBeenCalledWith('TestPassword', 'fake-salt')
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO users'), expect.arrayContaining(['TestUser', 'hashed-password', 'admin']));
    });

    it('Returns 401 if user fails to enter username', async () => {
        const response = await request(app).post('/api/addUser').send({
            password: 'TestPassword',
            role: 'admin'
        })

        expect(response.statusCode).toBe(401);
        expect(response.body).toEqual({
            error: 'Must enter Username to create User.',
            field: 'username'
        })
    });

    it('Returns 401 if user fails to enter password', async () => {
        const response = await request(app).post('/api/addUser').send({
            username: 'TestUser',
            role: 'admin'
        });

        expect(response.statusCode).toBe(401);
        expect(response.body).toEqual({
            error: 'Must enter Password to create User.',
            field: 'password'
        })
    })

    it('Returns 500 if user fails to add new user', async () => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).post('/api/addUser').send({
            username: 'TestUser',
            password: 'TestPassword',
            role: 'admin'
        });

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    })
});

describe('DELETE /api/deleteUser/:user_id', () => {
    it('Returns 200 when user is sucessfully deleted', async () => {
        const response = await request(app).delete('/api/deleteUser/7');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: 'User deleted' });
    });
    it('Returns 500 if user fails to delete user', async () => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).delete('/api/deleteUser/a');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({ error: 'Internal Server Error' });
    })
});

describe('GET /api/getUsers', () => {
    it('Returns 200 if users are succesfully retrieved', async () => {
        const rows = [{
            username: 'TestUser',
            password: 'TestPassword',
            role: 'admin'
        }]
        db.query.mockResolvedValueOnce({ rows });

        const response = await request(app).get('/api/getUsers');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual(rows);
    });

    it('Returns 500 if users are not retrieved', async () => {
        db.query.mockRejectedValue(new Error('DB error'));

        const response = await request(app).get('/api/getUsers');

        expect(response.statusCode).toBe(500);
        expect(response.body).toEqual({error: 'Internal Server Error'});
    })
});