import {
  BankOutlined,
  DollarOutlined,
  FileSearchOutlined,
  HistoryOutlined,
  UploadOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { unwrapResult } from '@reduxjs/toolkit';
import { Button, Divider, Form, Image, Input, Select, Table, Upload, message } from 'antd';
import { t } from 'i18next';
import moment from 'moment';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import CurrencyFormat from 'react-currency-format';
import QRCode from 'react-qr-code';
import { useDispatch, useSelector } from 'react-redux';
import api from '../api';
import { getUserTransaction, userDeposit, userWithdraw } from '../features/transaction/transactionSlice';
import { changePassword, getSysStatus, logout, updateInfo, whoami } from '../features/user/userSlice';
import { formatMoney, removeDotComma } from '../utils';
import { TRANSACTION_STATUS, TRANSACTION_TYPE } from '../utils/constants';
import { useNavigate } from 'react-router-dom';
import useWebSocket from 'react-use-websocket';
const Sidebar = () => {
  const dispatch = useDispatch();
  const query = new URLSearchParams(window.location.search);
  const navigate = useNavigate();
  useEffect(() => {
    if (query.get('tab') === 'HistoryPlay') {
      navigate('/user_center');
      setComponentSelected('renderLichSuChoi');
    }
  }, [query]);
  const [componentSelected, setComponentSelected] = useState('renderNapTaiSan');
  const [form] = Form.useForm();
  const [formDeposit] = Form.useForm();
  const [formWithdraw] = Form.useForm();
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const transactionData = useSelector((state) => state.transaction.data);
  const { user, sys } = useSelector((state) => state.user);

  const [bank_name, setBankName] = useState('');
  const [bank_number, setBankNumber] = useState('');
  const [bank_holder, setBankHolder] = useState('');

  const [urlFront, setUrlFront] = useState('');
  const [urlBack, setUrlBack] = useState('');
  const [bankData, setBankData] = useState([]);
  // local cache of all transactions to filter from for snappier UI
  const [allTransactions, setAllTransactions] = useState([]);
  // default: no filtering — show all transactions until user clicks a filter button
  const [txTypeFilter, setTxTypeFilter] = useState(null); // null = don't filter by type
  const [txStatusFilter, setTxStatusFilter] = useState(null); // null = show all statuses
  // normalized helpers (always uppercase or null) to avoid case-mismatch between API and constants
  const txTypeFilterNorm = txTypeFilter ? txTypeFilter.toString().toUpperCase() : null;
  const txStatusFilterNorm = txStatusFilter ? txStatusFilter.toString().toUpperCase() : null;
  // keep a cached copy of transactions from redux for local filtering (instant UI)
  const { lastJsonMessage } = useWebSocket(
      process.env.NODE_ENV === 'development' ? process.env.REACT_APP_SOCKET_URL_DEV : process.env.REACT_APP_SOCKET_URL,
  );
  useEffect(() => {
    if (Array.isArray(transactionData)) {
      setAllTransactions(transactionData);
    } else {
      setAllTransactions([]);
    }
  }, [transactionData]);
  console.log("lastJsonMessage, ", lastJsonMessage)
  useEffect(() => {
    if (lastJsonMessage !== null) {
      const { type } = lastJsonMessage;
      if (type === 'session') {
        dispatch(getUserTransaction());
      }
    }
  }, [lastJsonMessage, dispatch]);
  // memoized filtered transactions so UI updates as soon as data or filters change
  const filteredTransaction = useMemo(() => {
    if (!Array.isArray(allTransactions)) return [];
    // special mode: exclude bet transactions (used by the "Hiển thị tất cả" button per request)
    if (txTypeFilterNorm === '__NO_BET__' && !txStatusFilterNorm) {
      return allTransactions.filter((item) => (item.type || '').toString().toUpperCase() !== TRANSACTION_TYPE.BET);
    }

    // if no filters applied, return all transactions (matches user's expectation of "Hiển thị tất cả")
    if (!txTypeFilterNorm && !txStatusFilterNorm) {
      return allTransactions.filter((item) => (item.type || '').toString().toUpperCase() !== TRANSACTION_TYPE.BET);
    }

    return allTransactions.filter((item) => {
      // normalize incoming values to uppercase for robust matching
      const type = (item.type || '').toString().toUpperCase();
      const status = (item.status || '').toString().toUpperCase();

      // if txTypeFilter is set, only keep matching types
      if (txTypeFilterNorm && type !== txTypeFilterNorm) return false;
      // if txStatusFilter is set, only keep matching statuses
      if (txStatusFilterNorm && status !== txStatusFilterNorm) return false;
      return true;
    });
  }, [allTransactions, txTypeFilterNorm, txStatusFilterNorm]);
  // console.log("bank_name", bank_name)
  // console.log("bank_number", bank_number)
  // console.log("bank_holder", bank_holder) 
  const fetchUser = useCallback(async () => {
    try {
      // use the payload returned by whoami to avoid stale selector timing issues
      const me = await dispatch(whoami()).then(unwrapResult);
      const payload = me || {};
      // populate local state from returned payload
      setUrlFront(payload.id_front || '');
      setUrlBack(payload.id_back || '');
      setBankName(payload.bank_name || '');
      setBankNumber(payload.bank_number || '');
      setBankHolder(payload.bank_holder || '');
      form.setFieldsValue({
        bank_name: payload.bank_name,
        bank_number: payload.bank_number,
        bank_holder: payload.bank_holder,
        id_number: payload.id_number,
        fullname: payload.fullname,
        phone: payload.phone,
        id_front: payload.id_front,
        id_back: payload.id_back,
      });
    } catch (error) {
      message.error('Lỗi khi lấy thông tin tài khoản');
      dispatch(logout());
    }
  }, [dispatch, form]);

  const getBankInfo = async () => {
    try {
      const { data } = await api.get('/banks');
      setBankData(data);
    } catch (error) {
      console.log(error);
    }
  };
  
  useEffect(() => {
    fetchUser();
    dispatch(getUserTransaction());
    dispatch(getSysStatus());
    getBankInfo();
  }, [dispatch, fetchUser]);

  useEffect(() => {
    fetchUser();
  }, [componentSelected, fetchUser]);

  const renderThongTinTaiKhoan = () => {
    const onFinish = async (values) => {
      const { bank_name, bank_number, bank_holder, id_number, id_front, id_back } = values;
      try {
        await dispatch(updateInfo({ bank_name, bank_number, bank_holder, id_number, id_front, id_back })).then(
          unwrapResult,
        );
        message.success(`${t('update_success')}`);
      } catch (error) {
        message.error(`${t('update_fail')}`);
      }
    };
    message.config({
      maxCount: 1,
    });

    const onHandleUploadFront = {
      name: 'file',
      action: `${process.env.REACT_APP_API_URL}/upload`,
      onChange(info) {
        if (info.file.status === 'uploading') {
          message.loading('Đang tải lên');
        }
        if (info.file.status === 'done') {
          setUrlFront(info.file.response.url);
          form.setFieldsValue({
            id_front: info.file.response.url,
          });
          message.success(`Tải lên thành công`);
        } else if (info.file.status === 'error') {
          message.error(`${info.file.name} file upload failed.`);
        }
      },
    };

    const onHandleUploadBack = {
      name: 'file',
      action: `${process.env.REACT_APP_API_URL}/upload`,
      onChange(info) {
        if (info.file.status === 'uploading') {
          message.loading('Đang tải lên');
        }
        if (info.file.status === 'done') {
          setUrlBack(info.file.response.url);
          form.setFieldsValue({
            id_back: info.file.response.url,
          });
          message.success(`Tải lên thành công`);
        } else if (info.file.status === 'error') {
          message.error(`${info.file.name} file upload failed.`);
        }
      },
    };

    return (
      <div className='flex flex-col w-80'>
        <span className='flex bg-[#02142b] px-16 h-10 font-bold text-xl text-white items-center '>
          {t('account_info')}
        </span>
        <div className='mx-2 mt-2'>
          <Form form={form} onFinish={onFinish}>
            <span className='text-white text-base'>{t('bank_name')}</span>
            <Form.Item name='bank_name'>
              <Select placeholder={t('bank_name')} showSearch>
                <Select.Option value='Vietcombank'>Vietcom Bank</Select.Option>
                <Select.Option value='Exim Bank'>Exim Bank</Select.Option>
                <Select.Option value='Vietin Bank'>Vietin Bank</Select.Option>
                <Select.Option value='SacomBank'>SacomBank</Select.Option>
                <Select.Option value='Vietnam Prosperity Joint-Stock Commercial Bank'>
                  Vietnam Prosperity Joint-Stock Commercial Bank
                </Select.Option>
                <Select.Option value='Techcombank'>Techcombank</Select.Option>
                <Select.Option value='BIDV Bank'>BIDV Bank</Select.Option>
                <Select.Option value='MB Bank'>MB Bank</Select.Option>
                <Select.Option value='KienLong Bank'>KienLong Bank</Select.Option>
                <Select.Option value='HD Bank'>HD Bank</Select.Option>
                <Select.Option value='SHB Bank'>SHB Bank</Select.Option>
                <Select.Option value='SCB Bank'>SCB Bank</Select.Option>
                <Select.Option value='ACB Bank'>ACB Bank</Select.Option>
                <Select.Option value='AB Bank'>AB Bank</Select.Option>
                <Select.Option value='Agri Bank'>Agri Bank</Select.Option>
                <Select.Option value='Bac A Bank'>Bac A Bank</Select.Option>
                <Select.Option value='BaoViet Bank'>BaoViet Bank</Select.Option>
                <Select.Option value='DONGA Bank'>DONGA Bank</Select.Option>
                <Select.Option value='GP Bank'>GP Bank</Select.Option>
                <Select.Option value='INDOVINA Bank'>INDOVINA Bank</Select.Option>
                <Select.Option value='LienViet Post Bank'>LienViet Post Bank</Select.Option>
                <Select.Option value='Maritime'>Maritime</Select.Option>
                <Select.Option value='Nam A Bank'>Nam A Bank</Select.Option>
                <Select.Option value='Navi Bank'>Navi Bank</Select.Option>
                <Select.Option value='NCB'>NCB</Select.Option>
                <Select.Option value='OCB (PHUONG DONG)'>OCB (PHUONG DONG)</Select.Option>
                <Select.Option value='PG Bank'>PG Bank</Select.Option>
                <Select.Option value='PVCOM Bank'>PVCOM Bank</Select.Option>
                <Select.Option value='SaiGon Bank'>SaiGon Bank</Select.Option>
                <Select.Option value='SaA Bank'>SaA Bank</Select.Option>
                <Select.Option value='ShinHan Bank'>ShinHan Bank</Select.Option>
                <Select.Option value='Tien Phong Bank'>Tien Phong Bank</Select.Option>
                <Select.Option value='United Overseas Bank'>United Overseas Bank</Select.Option>
                <Select.Option value='VIB Bank'>VIB Bank</Select.Option>
                <Select.Option value='VietABank'>VietABank</Select.Option>
                <Select.Option value='VPBANK'>VPBANK</Select.Option>
              </Select>
            </Form.Item>

            <span className='text-white text-base'>{t('bank_num')}</span>
            <Form.Item name='bank_number'>
              <Input type='number' placeholder={t('bank_num')} />
            </Form.Item>
            <span className='text-white text-base'>{t('bank_holder')}</span>

            <Form.Item name='bank_holder'>
              <Input placeholder={t('bank_holder')} />
            </Form.Item>
            <span className='text-white text-base'>{t('id_num')}</span>

            <Form.Item name='id_number'>
              <Input type='number' placeholder={t('id_num')} />
            </Form.Item>

            {!user.isVerified && (
              <>
                <p className='text-white text-base'>{t('id_front')}</p>
                <Form.Item name='id_front'>
                  <Upload {...onHandleUploadFront} accept='.png, .jpg, .jpeg, .PNG, .JPG, .JPEG' showUploadList={false}>
                    <Button icon={<UploadOutlined />}>
                      {t('upload_image')}
                    </Button>
                  </Upload>
                </Form.Item>
                {urlFront && <Image className='rounded-xl' src={urlFront} width={40} height={40} />}

                <p className='text-white text-base'>{t('id_back')}</p>
                <Form.Item name='id_back'>
                  <Upload {...onHandleUploadBack} accept='.png, .jpg, .jpeg, .PNG, .JPG, .JPEG' showUploadList={false}>
                    <Button icon={<UploadOutlined />}>
                      {t('upload_image')}
                    </Button>
                  </Upload>
                </Form.Item>
                {urlBack && <Image className='rounded-xl' src={urlBack} width={40} height={40} />}
              </>
            )}

            <Form.Item>
              <Button disabled={user.isVerified} className='w-full' type='primary' htmlType='submit'>
                {t('update')}
              </Button>
            </Form.Item>
          </Form>
        </div>
        <div className='bg-[rgba(255,255,255,.2)] mx-2 my-2 rounded-lg mb-6'>
          <div className='flex mx-2 flex-col'>
            <span className=' px-6 w-72 py-4 '>
              <span className='font-bold text-white'>{t('note')}:</span>
              <p className='text-white'>{t('note1')}</p>
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderThongTinCaNhan = () => {
    const onFinish = async (values) => {
      const { fullname, phone } = values;
      try {
        await dispatch(updateInfo({ fullname, phone })).then(unwrapResult);
        message.success(t('update_success'));
      } catch (error) {
        message.error(`${t('update_fail')}: ${error}`);
      }
    };

    const onChangePassword = async (values) => {
      const { oldPassword, newPassword, confirmPassword } = values;

      if (newPassword !== confirmPassword) {
        message.error(`${t('password_not_match')}`);
        return;
      }

      try {
        await dispatch(changePassword({ oldPassword, newPassword })).then(unwrapResult);
        message.success(`${t('update_success')}`);
      } catch (error) {
        message.error(error);
      }
    };

    return (
      <div className='flex flex-col w-80'>
        <span className='flex bg-[#02142b] px-16 h-10 font-bold text-xl text-white items-center '>
          {t('user_info')}
        </span>
        <div className='mx-2'>
          <Form onFinish={onFinish}>
            <span className='text-white text-base'>{t('fullname')}</span>
            <Form.Item name='fullname'>
              <Input disabled={user.fullname} placeholder={t('fullname')} />
            </Form.Item>

            <span className='text-white text-base'>{t('phone')}</span>
            <Form.Item name='phone'>
              <Input disabled={user.phone} type='number' placeholder={t('phone')} />
            </Form.Item>
          </Form>
        </div>

        <div className='mx-2'>
          <Form onFinish={onChangePassword}>
            <span className='text-white text-base'>{t('change_password')}</span>
            <Form.Item name='oldPassword'>
              <Input placeholder={t('change_password')} />
            </Form.Item>

            <span className='text-white text-base'>{t('new_password')}</span>
            <Form.Item name='newPassword'>
              <Input placeholder={t('new_password')} />
            </Form.Item>

            <span className='text-white text-base'>{t('confirm_password')}</span>
            <Form.Item name='confirmPassword'>
              <Input placeholder={t('confirm_password')} />
            </Form.Item>

            <Form.Item>
              <Button className='w-full' type='primary' htmlType='submit'>
                {t('update')}
              </Button>
            </Form.Item>
          </Form>
        </div>
        <div className='bg-[rgba(255,255,255,.2)] mx-2 my-2 rounded-lg'>
          <div className='flex mx-2 flex-col'>
            <span className=' px-6 py-4 w-72'>
              <span className='font-bold text-white'>{t('note')}:</span>
              <p className='text-white'>{t('note2')}</p>
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderNapTaiSan = () => {
    const onFinish = async (values) => {
      if (values.amount < sys.minDeposit) {
        message.error(`${t('so_tien_toi_thieu')} ${formatMoney(sys.minDeposit)}`);
        return;
      }
      console.log(bank_name||bank_number||bank_holder)
      const data = {
        bank_name: bank_name,
        bank_number: bank_number,
        bank_holder: bank_holder,
        username: user.username,
        amount: Number(depositAmount),
        type: TRANSACTION_TYPE.DEPOSIT,
      };
      if (Number(depositAmount) < 100000) {
        message.error('Cho phép nạp tối thiểu 100.000');
        return;
      }
      if (!bank_name||!bank_number||!bank_holder) {
        message.error('Vui lòng cập nhật thông tin ngân hàng');
        return;
      }
      try {
        await dispatch(userDeposit(data)).then(unwrapResult);
        message.success(`${t('deposit_success')}`);
        dispatch(getUserTransaction());
        formDeposit.resetFields();
      } catch (error) {
        message.error(error);
      }
    };

  // RenderAmountButton removed (unused) to satisfy linter

    return (
      <div className='flex flex-col w-80'>
        <span className='flex bg-[#02142b] justify-center h-10 font-bold text-xl text-white items-center mb-2'>
          {t('deposit')}
        </span>
        <div className='mx-2'>
          <div className='flex justify-between'>
            <span className='text-white'>{t('balance')}:</span>
            <span className='text-white'>{formatMoney(user.balance)}</span>
          </div>
          <Divider type='horizontal' className='bg-white' />
          <Form form={formDeposit} onFinish={onFinish}>
            <span className='text-white text-base'>{t('deposit_type')} : Internet Banking</span>
            <Form.Item name='method'>
              <Select size='large' defaultValue='atm'>
                <Select.Option value='atm'>ATM</Select.Option>
              </Select>
            </Form.Item>
            <span className='text-white text-base'>{t('input_money')}</span>
            {/* <Form.Item name='amount'>
              <Input size='large' type='number' placeholder={t('input_money')} />
            </Form.Item> */}

            <CurrencyFormat
              className='w-full h-8 px-2 rounded-sm mb-4'
              value={depositAmount}
              thousandSeparator=','
              decimalSeparator='.'
              onValueChange={(values) => {
                  const { value } = values;
                  setDepositAmount(Number(value));
                  formDeposit.setFieldValue('amount', Number(value));
                }}
            />

            {/* <div>
              <RenderAmountButton />
            </div> */}

            <Form.Item>
              <Button className='w-full' type='primary' htmlType='submit'>
                {t('confirm')}
              </Button>
            </Form.Item>
          </Form>
        </div>

        <div className='flex flex-col'>
          <span className='px-2 w-72'>
            <span className='font-bold text-white'>{t('payment_method')}:</span>
            <p className='text-white'>
              {t('deposit1')}
              <span className='flex'>
                {t('deposit2')} : <span className='text-red-600 ml-2'>{user.username}</span>
              </span>
              {t('deposit3')}
            </p>
          </span>
        </div>

        {bankData.length > 0 &&
          bankData.map((item) => {
            return item.type === 'BANK' ? (
              <div className='bg-[rgba(255,255,255,.2)] mx-2 my-2 rounded-lg'>
                <span className='flex flex-col px-2 py-3 w-72'>
                  <span className='font-semibold my-1 text-white text-lg '>
                    {t('bank_name')}: {item?.bank_name}
                  </span>
                  <span className='font-semibold my-1 text-white text-lg '>
                    {t('bank_num')}: {item?.bank_number}
                  </span>
                  <span className='font-semibold my-1 text-white text-lg '>
                    {t('bank_holder')}: {item?.bank_holder}
                  </span>
                </span>
              </div>
            ) : item.type === 'USDT' ? (
              <div className='bg-[rgba(255,255,255,.2)] mx-2 my-2 rounded-lg'>
                <span className='flex flex-col px-2 py-3 w-72'>
                  <span className='font-semibold my-1 text-white text-lg '>USDT (BEP20)</span>
                  <span className='font-semibold my-1 text-white text-lg '>
                    {t('usdt_address')}: {item?.USDT_address}
                  </span>
                  <div>
                    <span className='font-semibold text-white text-lg'>{t('scan_qr')} </span>
                    <QRCode size={140} bgColor='#fff' value={item?.USDT_address} />
                  </div>
                </span>
              </div>
            ) : null;
          })}

        <div className='flex flex-col bg-[rgba(255,255,255,.2)] mx-2 rounded-lg mt-6 py-4 mb-4'>
          <span className='px-2 w-72'>
            <span className='font-semibold text-sm text-white'>{t('note')}:</span>
            <span className='flex flex-col'>
              <span className='text-white text-sm'>{t('deposit_note1')}</span>
              <span className='text-white text-sm'>{t('deposit_note2')}</span>
              <span className='text-white text-sm'>{t('deposit_note3')}</span>
              <span className='text-white text-sm'>{t('deposit_note4')}</span>
              <span className='text-white text-sm'>{t('deposit_note5')}</span>
              <span className='text-white text-sm'>{t('deposit_note6')}</span>
            </span>
          </span>
        </div>
      </div>
    );
  };

  const renderRutTaiSan = () => {
    const onFinish = async (values) => {
      const data = {
        bank_name: bank_name,
        bank_number: bank_number,
        bank_holder: bank_holder,
        username: user.username,
        amount: Number(withdrawAmount),
        type: TRANSACTION_TYPE.WITHDRAW,
      };
      if (!bank_name||!bank_number||!bank_holder) {
        message.error('Vui lòng cập nhật thông tin ngân hàng');
        return;
      }
      // if (removeDotComma(withdrawAmount) < sys.minWithdraw) {
      //   message.error(`${t('min_withdraw')} ${formatMoney(sys.minWithdraw)}`);
      //   return;
      // }
      if (Number(withdrawAmount) < 100000) {
        message.error('Cho phép rút tối thiểu 100.000');
        return
      }
        try {
          await dispatch(userWithdraw(data)).then(unwrapResult);
          dispatch(getUserTransaction());
          dispatch(whoami());
          message.success(`${t('withdraw_success')}`);
          formWithdraw.resetFields();
        } catch (error) {
          message.error(error);
        }
    };

  // RenderAmountButton removed (unused) to satisfy linter

    return (
      <div className='flex flex-col w-80'>
        <span className='flex bg-[#02142b] h-10 font-bold text-xl justify-center text-white items-center mb-2'>
          {t('withdraw')}
        </span>
        <div className='mx-2'>
          <div className='flex justify-between'>
            <span className='text-white'>{t('balance')}:</span>
            <span className='text-white'>{formatMoney(user.balance)}</span>
          </div>
          <Divider type='horizontal' className='bg-white' />
          <Form form={formWithdraw} onFinish={onFinish}>
            <span className='text-white text-base'>{t('method_withdraw')} : Internet Banking</span>

            <Form.Item name='method'>
              <Select size='large' defaultValue='atm'>
                <Select.Option value='atm'>ATM</Select.Option>
              </Select>
            </Form.Item>

            {/* <p className='text-white'>
              {t('min_withdraw')}: {formatMoney(sys.minWithdraw)}
            </p>
            <p className='text-white'>
              {t('fee_withdraw')} : {formatMoney(sys.feeWithdraw)}%
            </p> */}

            <span className='text-white text-base'>{t('input_money')}</span>
            <div className='flex'>
              <CurrencyFormat
                className='w-full h-8 px-2 rounded-sm mb-4'
                value={withdrawAmount}
                thousandSeparator=','
                decimalSeparator='.'
                onValueChange={(values) => {
                  const { value } = values;
                  setWithdrawAmount(Number(value));
                  formWithdraw.setFieldValue('amount', Number(value));
                }}
              />

              <Button
                onClick={() => {
                  if (user.balance > 0) {
                    formWithdraw.setFieldValue('amount', user.balance);
                    setWithdrawAmount(user.balance);
                  } else {
                    setWithdrawAmount(0);
                    formWithdraw.setFieldValue('amount', 0);
                  }
                }}
              >
                {t('max')}
              </Button>
            </div>

            {/* <RenderAmountButton /> */}

            <Form.Item>
              <Button className='w-full' type='primary' htmlType='submit'>
                {t('withdraw')}
              </Button>
            </Form.Item>
          </Form>
        </div>

        <div className='flex flex-col bg-[rgba(255,255,255,.2)] mx-2 rounded-lg mt-6 py-4'>
          <span className='px-2 w-72'>
            <span className='font-semibold text-sm text-white'>Ghi chú:</span>
            <span className='flex flex-col'>
              <span className='text-white text-sm'>{t('deposit_note1')}</span>
              <span className='text-white text-sm'>{t('deposit_note2')}</span>
              <span className='text-white text-sm'>{t('deposit_note3')} </span>
              <span className='text-white text-sm'>{t('deposit_note4')}</span>
              <span className='text-white text-sm'>{t('deposit_note5')}</span>
              <span className='text-white text-sm'>{t('deposit_note6')} </span>
            </span>
          </span>
        </div>

        {/* <div className='flex flex-col bg-[rgba(255,255,255,.2)] mx-2 rounded-lg mt-6 py-4  mb-6'>
          <span className='px-2 w-72 '>
            <span className='font-semibold text-sm text-white'>Ghi chú:</span>
            <span className='flex flex-col'>
              <span className='text-white text-sm'>
                1. Sau khi thành viên điền số tài khoản lần đầu tiên sẽ bị ràng buộc vĩnh viễn mà không có bất kỳ sự
                thay đổi nào.
              </span>

              <span className='text-white text-sm'>
                2. Để ngăn những người quan tâm sử dụng trang web này như một công cụ gian lận: Vui lòng xác nhận thông
                tin tài khoản của bạn trước khi đăng ký.
              </span>

              <span className='text-white text-sm'>
                3. Nếu bạn cần thay đổi thông tin vì lý do cần thiết, vui lòng liên hệ với nhân viên dịch vụ khách hàng.
              </span>

              <span className='text-white text-sm'>
                4. Nếu bạn sử dụng nền tảng này để thực hiện bất kỳ hành vi gian lận rửa tiền nào, công ty có quyền xem
                xét tài khoản thành viên hoặc chấm dứt vĩnh viễn các dịch vụ của thành viên mà không cần thông báo
                trước.
              </span>
            </span>
          </span>
        </div> */}
      </div>
    );
  };

  const renderLichSuChoi = () => {
    const filterBetTransaction = transactionData.filter((item) => item.type === TRANSACTION_TYPE.BET);
    const columns = [
      {
        title: <span>{t('time')}</span>,
        dataIndex: 'createdAt',
        key: 'createdAt',
        render: (text) => <span className='text-xs'>{moment(text).format('DD/MM/YYYY HH:mm:ss')}</span>,
      },
      {
        title: <span>{t('amount_money')}</span>,
        dataIndex: 'betAmount',
        key: 'betAmount',
        // if the transaction is pending the API puts the amount in `amount` instead of `betAmount`
        render: (text, record) => {
          const status = (record.status || '').toString().toUpperCase();
          const value = status === TRANSACTION_STATUS.PENDING ? record.amount : text;
          return <>{formatMoney(value || 0)}</>;
        },
      },
      {
        title: <span>{t('type')}</span>,
        dataIndex: 'betType',
        key: 'betType',
        render: (text) =>
          text === 'BUY' ? (
            <span className='text-green-400'>{t('up')}</span>
          ) : (
            <span className='text-red-400'>{t('down')}</span>
          ),
      },
      {
        title: <span>{t('result')}</span>,
        dataIndex: 'betResult',
        key: 'betResult',
        // receive _value and full record so we can check status for pending bets
        render: (_value, record) => {
          const status = (record.status || '').toString().toUpperCase();
          if (status === TRANSACTION_STATUS.PENDING) {
            return <span className='text-yellow-400'>{t('pending') || 'Đang chờ'}</span>;
          }
          const res = (_value || '').toString().toUpperCase();
          if (res === 'WIN') return <span className='text-green-400'>{t('lai')}</span>;
          if (res === 'LOSE' || res === 'LOST' || res === 'LOSES') return <span className='text-red-400'>{t('lo')}</span>;
          // fallback: show dash
          return <span className='text-gray-300'>-</span>;
        },
      },
    ];

    return (
      <div>
        <span className='flex bg-[#02142b] w-80 px-16 h-10 font-bold text-xl justify-center text-white items-center '>
          {t('history_transaction')}
        </span>

        <Table
          rowClassName={(record, index) =>
            index % 2 === 0 ? 'bg-[#02142b] text-white hover:text-black' : 'bg-[#02142b] text-white hover:text-black'
          }
          columns={columns}
          dataSource={filterBetTransaction}
        />
      </div>
    );
  };

  const renderLichSuNapRut = () => {
  const filterTransaction = filteredTransaction;
  console.log("filterTransaction", filterTransaction)
  // columns removed because the table view was replaced with stacked cards

    return (
      <div>
        <span className='flex bg-[#02142b] w-80 justify-center px-16 h-10 font-bold text-xl text-white items-center '>
          {t('history_dep_with')}
        </span>

        <div className='w-80 p-3'>
        <div className='form'>
          <div className='left'>
            <div className='link-btn-block flex flex-col gap-2 mt-6'>
              <button
                type='button'
                onClick={() => {
                  // toggle special "show all but exclude bets" mode
                  if (txTypeFilterNorm === '__NO_BET__' && !txStatusFilterNorm) {
                    setTxTypeFilter('__NO_BET__');
                    setTxStatusFilter(null);
                  } else {
                    setTxTypeFilter('__NO_BET__');
                    setTxStatusFilter(null);
                  }
                }}
                className={`text-center mx-auto border px-2 mb-2 pt-2 rounded-lg ${txTypeFilterNorm === '__NO_BET__' && !txStatusFilterNorm ? 'border-blue-500 bg-[rgba(59,130,246,0.06)]' : 'border-gray-600'}`}
              >
                <p className='text-sm md:text-base text-white'>Hiển thị tất cả</p>
              </button>
              <button
                type='button'
                onClick={() => {
                  if (txTypeFilterNorm === TRANSACTION_TYPE.DEPOSIT && txStatusFilterNorm === TRANSACTION_STATUS.PENDING) {
                    setTxTypeFilter(null);
                    setTxStatusFilter(null);
                  } else {
                    setTxTypeFilter(TRANSACTION_TYPE.DEPOSIT);
                    setTxStatusFilter(TRANSACTION_STATUS.PENDING);
                  }
                }}
                className={`text-center mx-auto border px-2 mb-2 pt-2 rounded-lg ${txTypeFilterNorm === TRANSACTION_TYPE.DEPOSIT && txStatusFilterNorm === TRANSACTION_STATUS.PENDING ? 'border-red-500 bg-[rgba(255,0,0,0.06)]' : 'border-gray-600'}`}
              >
                <p className='text-sm md:text-base text-green-600'>Nạp tiền chờ duyệt</p>
              </button>
              <div className='text-center mx-auto border border-gray-600 px-2 mb-2 pt-2 rounded-lg'>
                <p className='text-sm md:text-sm text-center mx-auto text-green-600'>
                  LỆNH NẠP TIỀN ĐÃ ĐƯỢC GỬI ĐI.
                  <br />
                  QUÝ KHÁCH VUI LÒNG CHUYỂN KHOẢN THEO STK THEO HƯỚNG DẪN NỘI DUNG CHUYỂN KHOẢN :
                  <span className='text-red-500 ml-1'>TÊN ĐĂNG NHẬP</span>
                </p>
              </div>
              <button
                type='button'
                onClick={() => {
                  if (txTypeFilterNorm === TRANSACTION_TYPE.DEPOSIT && txStatusFilterNorm === TRANSACTION_STATUS.CANCEL) {
                    setTxTypeFilter(null);
                    setTxStatusFilter(null);
                  } else {
                    setTxTypeFilter(TRANSACTION_TYPE.DEPOSIT);
                    setTxStatusFilter(TRANSACTION_STATUS.CANCEL);
                  }
                }}
                className={`text-center mx-auto border px-2 mb-2 pt-2 rounded-lg ${txTypeFilterNorm === TRANSACTION_TYPE.DEPOSIT && txStatusFilterNorm === TRANSACTION_STATUS.CANCEL ? 'border-red-500 bg-[rgba(255,0,0,0.06)]' : 'border-gray-600'}`}
              >
                <p className='text-sm md:text-base text-red-600'>Nạp tiền thất bại</p>
              </button>
              <button
                type='button'
                onClick={() => {
                  if (txTypeFilterNorm === TRANSACTION_TYPE.WITHDRAW && txStatusFilterNorm === TRANSACTION_STATUS.SUCCESS) {
                    setTxTypeFilter(null);
                    setTxStatusFilter(null);
                  } else {
                    setTxTypeFilter(TRANSACTION_TYPE.WITHDRAW);
                    setTxStatusFilter(TRANSACTION_STATUS.SUCCESS);
                  }
                }}
                className={`text-center mx-auto border px-2 mb-2 pt-2 rounded-lg ${txTypeFilterNorm === TRANSACTION_TYPE.WITHDRAW && txStatusFilterNorm === TRANSACTION_STATUS.SUCCESS ? 'border-green-500 bg-[rgba(255,0,0,0.06)]' : 'border-gray-600'}`}
              >
                <p className='text-sm md:text-base text-green-600'>Rút tiền thành công</p>
              </button>
            </div>

            <div className='mt-4 grid gap-3 max-h-[60vh] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-600'>
              {filterTransaction && filterTransaction.length > 0 ? (
                filterTransaction.map((item) => (
                  <div
                    className='precautions bg-[rgba(255,255,255,0.04)] rounded-lg p-3 w-full sm:w-72 shadow-sm'
                    key={item.id || item.createdAt}
                  >
                    <div className='mb-1'>
                      <span className='text-xs text-gray-300 block'>Ngày</span>
                      <p className='text-xs text-white'>{moment(item.createdAt).format('DD/MM/YYYY HH:mm:ss')}</p>
                    </div>

                    <div className='mb-1'>
                      <span className='text-xs text-gray-300 block'>Chi tiết</span>
                      <p className='text-xs text-white'>
                        <span className='text-white'>{item.type === TRANSACTION_TYPE.DEPOSIT? 'Nạp' : 'Rút'}:</span>
                        <span className='font-semibold ml-2 text-white'>{item.type === TRANSACTION_TYPE.DEPOSIT ? 'Ví điện tử' : 'Ngân hàng'}</span>
                      </p>
                      <p className='text-xs text-white'>
                        <span className='text-white'>Tên ngân hàng:</span>
                        <span className='ml-2 text-white'>{item.bank_holder?item.bank_holder:bank_holder}</span>
                      </p>
                      <p className='text-xs text-white'>
                        <span className='text-white'>Tên Tài khoản:</span>
                        <span className='ml-2 text-white'>{item.bank_name?item.bank_name:bank_name}</span>
                      </p>
                      <p className='text-xs text-white'>
                        <span className='text-white'>Số TK:</span>
                        <span className='ml-2 text-white'>{item.bank_number?item.bank_number:bank_number}</span>
                      </p>
                      <p className='text-xs text-white'>
                        <span className='text-white'>Trạng thái:</span>
                        <span className='ml-2 text-white'>
                          {(() => {
                            const st = (item.status || '').toString().toUpperCase();
                            return st === TRANSACTION_STATUS.PENDING
                              ? 'Đang chờ xử lý'
                              : st === TRANSACTION_STATUS.SUCCESS
                              ? 'Thành công'
                              : st === TRANSACTION_STATUS.CANCEL
                              ? 'Đã hủy'
                              : item.status;
                          })()}
                        </span>
                      </p>
                      <p className='text-xs text-white'>
                        <span className='text-white'>Số lượng:</span>
                        <span className='ml-2 text-white'>{formatMoney(item.amount || item.betAmount || 0)}</span>
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className='precautions bg-[rgba(255,255,255,0.04)] rounded-lg p-3 w-full sm:w-72'>
                  <p className='text-white'>Không có giao dịch nào.</p>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className='flex'>
        <div className='menu w-24 h-screen-fit border border-[#011021] border-r-sky-400 '>
          <div
            onClick={() => setComponentSelected('renderNapTaiSan')}
            className={`flex flex-col h-16 justify-center items-center text-center menu_item cursor-pointer my-4`}
          >
            <WalletOutlined
              style={{ color: componentSelected === 'renderNapTaiSan' ? 'white' : '#fff' }}
              className='text-xl'
            />
            <span className={`text-xs ${componentSelected === 'renderNapTaiSan' ? 'text-blue-400' : 'text-white'}`}>
              {t('deposit')}
            </span>
          </div>

          <div
            onClick={() => setComponentSelected('renderRutTaiSan')}
            className={`flex flex-col h-16 justify-center items-center text-center menu_item cursor-pointer my-4`}
          >
            <DollarOutlined
              style={{ color: componentSelected === 'renderRutTaiSan' ? 'white' : '#fff' }}
              className='text-xl'
            />
            <span className={`text-xs ${componentSelected === 'renderRutTaiSan' ? 'text-blue-400' : 'text-white'}`}>
              {t('withdraw')}
            </span>
          </div>

          <div
            onClick={() => setComponentSelected('renderThongTinTaiKhoan')}
            className={`flex flex-col h-16 justify-center items-center text-center menu_item cursor-pointer my-4`}
          >
            <BankOutlined
              style={{ color: componentSelected === 'renderThongTinTaiKhoan' ? 'white' : '#fff' }}
              className='text-xl'
            />
            <span
              className={`text-xs ${componentSelected === 'renderThongTinTaiKhoan' ? 'text-blue-400' : 'text-white'}`}
            >
              {t('account_info')}
            </span>
          </div>

          <div
            onClick={() => setComponentSelected('renderThongTinCaNhan')}
            className={`flex flex-col h-16 justify-center items-center text-center menu_item cursor-pointer my-4`}
          >
            <UserOutlined
              style={{ color: componentSelected === 'renderThongTinCaNhan' ? 'white' : '#fff' }}
              className='text-xl'
            />
            <span
              className={`text-xs ${componentSelected === 'renderThongTinCaNhan' ? 'text-blue-400' : 'text-white'}`}
            >
              {t('user_info')}
            </span>
          </div>

          <div
            onClick={() => setComponentSelected('renderLichSuChoi')}
            className={`flex flex-col h-16 justify-center items-center text-center menu_item cursor-pointer my-4`}
          >
            <HistoryOutlined
              style={{ color: componentSelected === 'renderLichSuChoi' ? 'white' : '#fff' }}
              className='text-xl'
            />
            <span className={`text-xs ${componentSelected === 'renderLichSuChoi' ? 'text-blue-400' : 'text-white'}`}>
              {t('history_transaction')}
            </span>
          </div>

          <div
            onClick={() => setComponentSelected('renderLichSuNapRut')}
            className={`flex flex-col h-16 justify-center items-center text-center menu_item cursor-pointer my-4`}
          >
            <FileSearchOutlined
              style={{ color: componentSelected === 'renderLichSuNapRut' ? 'white' : '#fff' }}
              className='text-xl'
            />
            <span className={`text-xs ${componentSelected === 'renderLichSuNapRut' ? 'text-blue-400' : 'text-white'}`}>
              {t('history_dep_with')}
            </span>
          </div>
        </div>

        <div id='content'>
          {componentSelected === 'renderThongTinTaiKhoan'
            ? renderThongTinTaiKhoan()
            : componentSelected === 'renderThongTinCaNhan'
            ? renderThongTinCaNhan()
            : componentSelected === 'renderNapTaiSan'
            ? renderNapTaiSan()
            : componentSelected === 'renderRutTaiSan'
            ? renderRutTaiSan()
            : componentSelected === 'renderLichSuChoi'
            ? renderLichSuChoi()
            : componentSelected === 'renderLichSuNapRut'
            ? renderLichSuNapRut()
            : renderThongTinTaiKhoan()}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
