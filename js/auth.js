import { supabase } from './supabase.js';

document.addEventListener('DOMContentLoaded', () => {
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  const formLogin = document.getElementById('login-form');
  const formSignup = document.getElementById('signup-form');

  const loginError = document.getElementById('login-error');
  const signupError = document.getElementById('signup-error');

  const btnLogin = document.getElementById('login-btn');
  const btnSignup = document.getElementById('signup-btn');

  // Tab Switching
  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabSignup.classList.remove('active');
    formLogin.classList.add('active');
    formSignup.classList.remove('active');
    loginError.textContent = '';
    signupError.textContent = '';
  });

  tabSignup.addEventListener('click', () => {
    tabSignup.classList.add('active');
    tabLogin.classList.remove('active');
    formSignup.classList.add('active');
    formLogin.classList.remove('active');
    loginError.textContent = '';
    signupError.textContent = '';
  });

  // Login Handle
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    setLoading(btnLogin, true, 'Sign In');
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      // redirection happens automatically in supabase.js onAuthStateChange
    } catch (err) {
      loginError.textContent = err.message;
    } finally {
      setLoading(btnLogin, false, 'Sign In');
    }
  });

  // Signup Handle
  formSignup.addEventListener('submit', async (e) => {
    e.preventDefault();
    signupError.textContent = '';
    
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;

    if (password !== confirm) {
      signupError.textContent = "Passwords do not match.";
      return;
    }

    if (password.length < 8) {
      signupError.textContent = "Password must be at least 8 characters.";
      return;
    }

    setLoading(btnSignup, true, 'Create Account');
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;
      
      if (data.session) {
        // Redirection happens in supabase.js
      } else {
        signupError.style.color = '#E8C97A'; // gold for success info
        signupError.textContent = "Registration successful! Please check your email to verify your account before logging in.";
        formSignup.reset();
      }
    } catch (err) {
      signupError.style.color = '#ff4d4d'; // reset to red on error
      signupError.textContent = err.message;
    } finally {
      setLoading(btnSignup, false, 'Create Account');
    }
  });

  // Helper for loading states
  function setLoading(btn, isLoading, originalText) {
    if (isLoading) {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span>';
    } else {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  }
});
