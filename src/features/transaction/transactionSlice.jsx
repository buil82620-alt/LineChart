import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../api';

export const getUserTransaction = createAsyncThunk('user/getUserTransaction', async (data, { rejectWithValue }) => {
  try {
    const response = await api.get('/transactions/user-history');
    return response?.data;
  } catch (err) {
    return rejectWithValue(err.response.data.errors);
  }
});

export const userDeposit = createAsyncThunk('user/userDeposit', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post('/transactions/user-deposit', data);
    return response?.data;
  } catch (err) {
    return rejectWithValue(err.response.data.errors);
  }
});

export const userWithdraw = createAsyncThunk('user/userWithdraw', async (data, { rejectWithValue }) => {
  try {
    const response = await api.post('/transactions/user-withdraw', data);
    return response?.data;
  } catch (err) {
    return rejectWithValue(err.response.data.errors);
  }
});

const TransactionSlice = createSlice({
  name: 'transaction',
  initialState: {
    data: [],
    isLoading: false,
  },
  reducers: {},
  extraReducers: {
    [getUserTransaction.pending]: (state, action) => {
      state.isLoading = true;
    },
    [getUserTransaction.fulfilled]: (state, action) => {
      state.data = action.payload;
      state.isLoading = false;
    },
    [getUserTransaction.rejected]: (state, action) => {
      state.isLoading = false;
    },
  },
});
export default TransactionSlice.reducer;
