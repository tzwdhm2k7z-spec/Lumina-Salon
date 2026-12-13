
import { configureStore, createSlice } from '@reduxjs/toolkit';

// Load saved login information when the application starts
const getSavedAuth = () => {
  try {
    const savedCustomer =
      localStorage.getItem('customer') ||
      sessionStorage.getItem('customer');

    const savedToken =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token');

    if (savedCustomer && savedToken) {
      return {
        user: JSON.parse(savedCustomer),
        token: savedToken
      };
    }
  } catch (error) {
    console.error('Unable to restore login information:', error);
  }

  return {
    user: null,
    token: null
  };
};

const authSlice = createSlice({
  name: 'auth',

  initialState: getSavedAuth(),

  reducers: {
    setUser: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
    },

    logout: (state) => {
      state.user = null;
      state.token = null;
    }
  }
});

export const { setUser, logout } = authSlice.actions;

const store = configureStore({
  reducer: {
    auth: authSlice.reducer
  }
});

export default store;
