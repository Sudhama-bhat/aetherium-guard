import { User } from '../types';

/**
 * NOTE FOR REVIEWERS & DEVELOPERS:
 * This service SIMULATES a backend API using the browser's localStorage.
 * This allows the application to be fully functional without a live server.
 * All functions are designed to mimic real asynchronous API calls.
 * 
 * To connect to a real backend, you would replace the logic in these functions
 * with `fetch` calls to your API endpoints as previously structured.
 */

const DB_KEY = 'aetherium-db';

// Helper to get the mock database from localStorage
const getDb = (): { [email: string]: User } => {
    try {
        const dbString = localStorage.getItem(DB_KEY);
        return dbString ? JSON.parse(dbString) : {};
    } catch (e) {
        return {};
    }
};

// Helper to save the mock database to localStorage
const saveDb = (db: { [email: string]: User }) => {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
};

// Initialize with a default admin user if the DB is empty
const initializeDb = () => {
    const db = getDb();
    if (Object.keys(db).length === 0) {
        // FIX: The admin user needs a fixed password for the mock login to work.
        // The object is cast to 'any' to include the non-standard 'password' property for the simulation.
        const adminUserWithPassword: any = {
            email: 'admin@aetherium.io',
            password: 'admin-password', // Default, fixed password for the admin
            role: 'admin',
            level: 99,
            badges: ['Founder'],
            progress: {},
        };
        db[adminUserWithPassword.email] = adminUserWithPassword;
        saveDb(db);
    }
};

initializeDb();


export const getUser = async (email: string): Promise<User | null> => {
    console.log(`Mock API: Fetching user ${email}`);
    await new Promise(res => setTimeout(res, 200)); // Simulate network delay
    const db = getDb();
    const user = db[email];
    if (user) {
        return user;
    }
    return null;
};

export const loginUser = async (email: string, password: string, role: 'user' | 'admin'): Promise<User> => {
    console.log(`Mock API: Attempting to log in ${email} as ${role}`);
    await new Promise(res => setTimeout(res, 500));
    const db = getDb();
    const user = db[email];

    if (!user) {
        throw new Error("User not found. Please sign up.");
    }
    // In a real app, passwords would be hashed. Here we do a simple check.
    // @ts-ignore - a mock password property for the simulation
    if (user.password !== password) {
        throw new Error("Invalid credentials.");
    }
    if (user.role !== role) {
        throw new Error(`You are not authorized to log in as ${role}.`);
    }

    return user;
};

export const loginWithGoogleAPI = async (): Promise<User> => {
    console.log(`Mock API: Attempting Google login`);
    await new Promise(res => setTimeout(res, 500));
    const db = getDb();
    const mockGoogleEmail = 'cadet.google@aetherium.io';
    
    let user = db[mockGoogleEmail];
    if (!user) {
        // If the Google user doesn't exist, create them
        // FIX: The 'User' type does not have a 'password' property.
        // To work with the mock authentication, the user object is created as 'any'
        // to include the password property for the mock DB.
        const newUserWithPassword: any = {
            email: mockGoogleEmail,
            password: 'google-provided-password', // Mock password
            role: 'user',
            level: 1,
            badges: ['First Flight'],
            progress: {},
        };
        db[mockGoogleEmail] = newUserWithPassword;
        saveDb(db);
        user = newUserWithPassword;
    }
    return user;
}

export const signupUser = async (email: string, password: string): Promise<User> => {
    console.log(`Mock API: Attempting to sign up ${email}`);
    await new Promise(res => setTimeout(res, 500));
    const db = getDb();

    if (db[email]) {
        throw new Error("An account with this email already exists.");
    }

    // FIX: The 'User' type does not have a 'password' property.
    // To work with the mock authentication, the user object is created as 'any'
    // to include the password property for the mock DB.
    const newUserWithPassword: any = {
        email,
        password,
        role: 'user',
        level: 1,
        badges: ['First Mission'],
        progress: {},
    };

    db[email] = newUserWithPassword;
    saveDb(db);

    return newUserWithPassword;
};


export const updateUser = async (user: User): Promise<User> => {
    console.log(`Mock API: Updating user ${user.email}`);
    await new Promise(res => setTimeout(res, 100));
    const db = getDb();
    if (!db[user.email]) {
        throw new Error("User not found for update.");
    }
    // In the mock, we need to preserve the password
    // @ts-ignore
    const existingPassword = db[user.email].password;
    // FIX: The 'User' type does not have a 'password' property.
    // To work with the mock authentication, the user object is created as 'any'
    // to include the password property for the mock DB.
    const userWithPassword: any = { ...user, password: existingPassword };
    db[user.email] = userWithPassword;
    saveDb(db);
    return user;
};

export const getAllUsers = async (): Promise<User[]> => {
    console.log('Mock API: Fetching all users');
    await new Promise(res => setTimeout(res, 300));
    const db = getDb();
    return Object.values(db).filter(u => u.role === 'user');
};