import { describe, it, expect } from 'vitest';
import { useUserStore } from '@/store/userStore';

describe('userStore 用户状态管理', () => {
  it('初始未登录状态', () => {
    localStorage.clear();
    useUserStore.setState({ token: null, user: null, isLoggedIn: false });
    const state = useUserStore.getState();
    expect(state.isLoggedIn).toBe(false);
    expect(state.token).toBeNull();
  });

  it('login 后 isLoggedIn 为 true 且 token 持久化', () => {
    useUserStore.getState().login('token-abc', { id: 2, username: 'lisi', name: '李四' });
    const state = useUserStore.getState();
    expect(state.isLoggedIn).toBe(true);
    expect(state.token).toBe('token-abc');
    expect(state.user?.username).toBe('lisi');
    expect(localStorage.getItem('bill.token')).toBe('token-abc');
  });

  it('logout 后清除登录态', () => {
    useUserStore.getState().logout();
    const state = useUserStore.getState();
    expect(state.isLoggedIn).toBe(false);
    expect(state.token).toBeNull();
    expect(localStorage.getItem('bill.token')).toBeNull();
  });
});
