import { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const savedUser = localStorage.getItem('agri_user');
        if (savedUser) {
            setUser(JSON.parse(savedUser));
        }
        setLoading(false);
    }, []);

    const login = async (phoneOrEmail, password) => {
        const res = await axios.post('/api/auth/login', { phoneOrEmail, password });
        setUser(res.data);
        localStorage.setItem('agri_user', JSON.stringify(res.data));
        return res.data;
    };

    const register = async (userData) => {
        try {
            console.log("Attempting registration with:", userData);
            const res = await axios.post('/api/auth/register', userData);
            console.log("Registration successful:", res.data);
            setUser(res.data);
            localStorage.setItem('agri_user', JSON.stringify(res.data));
            return res.data;
        } catch (err) {
            console.error("Registration hook error:", err.response || err);
            throw err;
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('agri_user');
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
