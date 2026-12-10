import './Login.css';
import React from "react";
import { Input, Tabs, Form, Checkbox, Button, message } from 'antd';
import { UserOutlined, LockOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import * as account from '../api/account.js';

const apiFail = (errorInfo) => {
  console.log('Failed:', errorInfo);
};

const SignIn = () => {
  const signIn = async (values) => {
    let token;
    try {
      token = await account.userLoginCheck(values);
      localStorage.setItem('userName', values.userName);
      localStorage.setItem('accessToken', token);
      await message.success('登入成功', 1);
      if (values.remember === true) {
        localStorage.setItem('accessToken', token);
      } else {
        localStorage.removeItem('accessToken');
      }
      window.location.href = "/articleList";
    } catch (err) {
      message.error('登入失敗，請確認帳號密碼', 3);
    }
  };

  return (
    <Form
      name="signIn"
      layout="vertical"
      size="large"
      requiredMark={false}
      initialValues={{ remember: true }}
      onFinish={signIn}
      onFinishFailed={apiFail}
      autoComplete="off"
    >
      <Form.Item
        label="帳號"
        name="userName"
        rules={[{ required: true, message: '請輸入帳號' }]}
      >
        <Input prefix={<UserOutlined />} placeholder="UserName" />
      </Form.Item>

      <Form.Item
        label="密碼"
        name="password"
        rules={[{ required: true, message: '請輸入密碼' }]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="Password" />
      </Form.Item>

      <Form.Item name="remember" valuePropName="checked">
        <Checkbox>保持登入</Checkbox>
      </Form.Item>

      <Form.Item style={{ marginBottom: 0 }}>
        <Button type="primary" htmlType="submit" block>
          登入
        </Button>
      </Form.Item>
    </Form>
  );
};

const SignUp = () => {
  const signUp = async (values) => {
    try {
      if (values.passwordCheck === values.password) {
        await account.userSingUp(values);
        await message.success('註冊成功', 1);
        window.location.href = "/";
      } else {
        message.error('兩次輸入的密碼不一致', 3);
      }
    } catch (err) {
      message.error(err?.response?.data?.message || '註冊失敗', 3);
    }
  };

  return (
    <Form
      name="signUp"
      layout="vertical"
      size="large"
      requiredMark={false}
      onFinish={signUp}
      onFinishFailed={apiFail}
      autoComplete="off"
    >
      <Form.Item
        label="帳號"
        name="userName"
        rules={[{ required: true, message: '請輸入帳號' }]}
      >
        <Input prefix={<UserOutlined />} placeholder="UserName" />
      </Form.Item>

      <Form.Item
        label="密碼"
        name="password"
        rules={[{ required: true, message: '請輸入密碼' }]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="Password" />
      </Form.Item>

      <Form.Item
        label="確認密碼"
        name="passwordCheck"
        rules={[{ required: true, message: '請再次輸入密碼' }]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="Confirm password" />
      </Form.Item>

      <Form.Item style={{ marginBottom: 0 }}>
        <Button type="primary" htmlType="submit" block>
          建立帳號
        </Button>
      </Form.Item>
    </Form>
  );
};

export default function LoginPage() {
  return (
    <div className="login-page">
      <a className="login-back" href="/articleList">
        <ArrowLeftOutlined /> 回到首頁
      </a>
      <div className="login-card">
        <div className="login-brand">
          <span className="blog-logo-mark login-logo">B</span>
          <h1>歡迎來到 Blog</h1>
          <p>登入以管理你的文章</p>
        </div>
        <Tabs
          defaultActiveKey="1"
          centered
          items={[
            { label: '登入', key: '1', children: <SignIn /> },
            { label: '註冊', key: '2', children: <SignUp /> },
          ]}
        />
      </div>
    </div>
  );
}
