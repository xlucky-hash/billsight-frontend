import { describe, it, expect, beforeEach } from 'vitest';
import {
  getToken,
  setToken,
  getStoredUser,
  setStoredUser,
  clearAuth,
} from '@/utils/auth';
import { TOKEN_KEY, USER_KEY } from '@/utils/constants';

describe('auth token 与用户信息存取', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('setToken 后 getToken 能取回', () => {
    setToken('test-token-123');
    expect(getToken()).toBe('test-token-123');
    expect(localStorage.getItem(TOKEN_KEY)).toBe('test-token-123');
  });

  it('初始无 token 返回 null', () => {
    expect(getToken()).toBeNull();
  });

  it('setStoredUser 后 getStoredUser 能取回完整对象', () => {
    const user = { id: 1, username: 'zhangsan', name: '张三' };
    setStoredUser(user);
    expect(getStoredUser()).toEqual(user);
  });

  it('存储的用户信息是 JSON 序列化', () => {
    setStoredUser({ id: 1, username: 'zhangsan', name: '张三' });
    const raw = localStorage.getItem(USER_KEY);
    expect(raw).toBe(JSON.stringify({ id: 1, username: 'zhangsan', name: '张三' }));
  });

  it('损坏的 JSON 返回 null 而非抛错', () => {
    localStorage.setItem(USER_KEY, '{not-valid-json');
    expect(getStoredUser()).toBeNull();
  });

  it('clearAuth 清除 token 和用户信息', () => {
    setToken('t');
    setStoredUser({ id: 1, username: 'a', name: '张三' });
    clearAuth();
    expect(getToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });
});
