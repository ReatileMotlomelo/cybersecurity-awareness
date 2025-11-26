// src/components/AuthPage.tsx
import '../styles/auth.css';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Truck, UserCog, Headphones, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { toast } from 'sonner';
import { supabaseDb, type User as AuthUser } from '../lib/supabase';
import { validateEmail, validatePassword, validateName, sanitizeInput } from '../lib/validation';
import { loginRateLimiter } from '../lib/rateLimiter';

const logoImage = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Ctext x="50" y="50" text-anchor="middle" dy=".3em" font-size="24" font-weight="bold" fill="%230ea5e9"%3ESky266%3C/text%3E%3C/svg%3E';

interface AuthPageProps {
  onLogin: (user: AuthUser | null) => void;
  onSignUp: (user: AuthUser | null) => void;
}

export default function AuthPage({ onLogin, onSignUp }: AuthPageProps) {
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [signupName, setSignupName] = useState<string>('');
  const [signupEmail, setSignupEmail] = useState<string>('');
  const [signupPassword, setSignupPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [role, setRole] = useState<'driver' | 'manager' | 'booking-agent'>('driver');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [waitingForVerification, setWaitingForVerification] = useState<boolean>(false);
  const [verificationEmail, setVerificationEmail] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      toast.error('Error', { description: 'Please fill in all fields' });
      return;
    }

    if (!validateEmail(loginEmail)) {
      toast.error('Error', { description: 'Please enter a valid email address' });
      return;
    }

    if (!loginRateLimiter.isAllowed(loginEmail)) {
      const remainingTime = Math.ceil(loginRateLimiter.getRemainingTime(loginEmail) / 60000);
      toast.error('Too many attempts', { 
        description: `Please wait ${remainingTime} minutes before trying again` 
      });
      return;
    }

    setIsLoading(true);
    const result = await supabaseDb.signIn(loginEmail, loginPassword);
    setIsLoading(false);

    if (result.error) {
      toast.error('Login Failed', { description: result.error });
      return;
    }

    if (result.user) {
      toast.success('Welcome back!', { description: `Hello, ${result.user.name}!` });
      onLogin(result.user);
    }
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log('Form submitted - handleSignUp called');
    console.log('Form data:', { signupName, signupEmail, role });
    
    if (!signupName || !signupEmail || !signupPassword || !confirmPassword) {
      console.log('Missing fields validation failed');
      toast.error('Error', { description: 'Please fill in all fields' });
      return;
    }

    console.log('Validating name...');
    if (!validateName(signupName)) {
      console.log('Name validation failed');
      toast.error('Error', { description: 'Please enter a valid name (letters only)' });
      return;
    }

    console.log('Validating email...');
    if (!validateEmail(signupEmail)) {
      console.log('Email validation failed');
      toast.error('Error', { description: 'Please enter a valid email address' });
      return;
    }

    console.log('Validating password...');
    const passwordValidation = validatePassword(signupPassword);
    if (!passwordValidation.valid) {
      console.log('Password validation failed:', passwordValidation.message);
      toast.error('Error', { description: passwordValidation.message });
      return;
    }

    console.log('Checking password match...');
    if (signupPassword !== confirmPassword) {
      console.log('Password match failed');
      toast.error('Error', { description: 'Passwords do not match' });
      return;
    }

    console.log('All validations passed, starting signup...');
    setIsLoading(true);
    
    try {
      console.log('About to call supabaseDb.signUp...');
      const result = await supabaseDb.signUp(signupEmail, signupPassword, signupName, role);
      console.log('SignUp completed, result:', result);
      
      if (result.error) {
        console.log('SignUp returned error:', result.error);
        toast.error('Signup Failed', { description: result.error });
        return;
      }

      if (result.message) {
        console.log('SignUp returned message:', result.message);
        toast.success('Account created!', { description: result.message });
        setWaitingForVerification(true);
        setVerificationEmail(signupEmail);
      } else if (result.user) {
        console.log('SignUp returned user:', result.user);
        toast.success('Account created!', { description: 'Welcome to Sky266!' });
        onSignUp(result.user);
      } else {
        console.log('SignUp returned unexpected result:', result);
        toast.error('Error', { description: 'Unexpected response from server' });
      }
    } catch (error) {
      console.error('SignUp threw error:', error);
      toast.error('Error', { description: 'Something went wrong. Please try again.' });
    } finally {
      console.log('Setting loading to false');
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg-pattern" />

      <Card className="auth-card">
        <CardHeader className="card-header">
          <div className="flex" style={{ display: 'block', textAlign: 'center' }}>
            <ImageWithFallback 
              src={logoImage}
              alt="Sky266 Courier Logo"
              className="auth-logo"
            />
          </div>
          <div>
            <CardTitle className="card-title">Sky266 Security Portal</CardTitle>
            <CardDescription className="card-description">
              Cybersecurity Training for Courier Operations
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent className="card-content">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="tabs-list">
              <TabsTrigger value="login" className="tab-trigger">Sign In</TabsTrigger>
              <TabsTrigger value="signup" className="tab-trigger">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="form">
                <div>
                  <Label htmlFor="login-email" className="field-label">Email Address</Label>
                  <div className="input-wrapper">
                    <Mail className="input-icon" />
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="name@sky266.com"
                      value={loginEmail}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLoginEmail(e.target.value)}
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="login-password" className="field-label">Password</Label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" />
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLoginPassword(e.target.value)}
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div className="row-between" style={{ marginTop: '0.4rem' }}>
                  <label className="small-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input type="checkbox" className="checkbox" />
                    Remember me
                  </label>
                  <button 
                    type="button" 
                    className="small-muted" 
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sky)' }}
                    onClick={async () => {
                      if (loginEmail) {
                        const result = await supabaseDb.resendVerificationEmail(loginEmail);
                        if (result.error) {
                          toast.error('Error', { description: result.error });
                        } else {
                          toast.success('Email sent!', { description: 'Check your inbox for verification link.' });
                        }
                      } else {
                        toast.error('Error', { description: 'Please enter your email first.' });
                      }
                    }}
                  >
                    Resend verification email
                  </button>
                </div>

                <Button type="submit" disabled={isLoading} className="btn-primary">
                  {isLoading ? 'Signing in...' : 'Sign In'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              {waitingForVerification ? (
                <div className="text-center space-y-4">
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-6">
                    <Mail className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                    <h3 className="text-white text-lg mb-2">Enter Verification Code</h3>
                    <p className="text-gray-400 mb-4">
                      We've sent a 6-digit code to <strong>{verificationEmail}</strong>
                    </p>
                    <div className="max-w-xs mx-auto mb-4">
                      <Input
                        type="text"
                        placeholder="Enter 6-digit code"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="text-center text-lg tracking-widest bg-gray-800 border-gray-700 text-white"
                        maxLength={6}
                      />
                    </div>
                    <div className="flex gap-3 justify-center">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setWaitingForVerification(false);
                          setVerificationEmail('');
                          setOtpCode('');
                        }}
                        className="border-gray-700 text-white hover:bg-gray-800"
                      >
                        Back to Signup
                      </Button>
                      <Button
                        onClick={async () => {
                          if (otpCode.length !== 6) {
                            toast.error('Error', { description: 'Please enter a 6-digit code' });
                            return;
                          }
                          setIsVerifying(true);
                          const result = await supabaseDb.verifyOTP(verificationEmail, otpCode);
                          setIsVerifying(false);
                          if (result.error) {
                            toast.error('Verification Failed', { description: result.error });
                          } else if (result.user) {
                            toast.success('Account verified!', { description: 'Welcome to Sky266!' });
                            onSignUp(result.user);
                          }
                        }}
                        disabled={isVerifying || otpCode.length !== 6}
                        className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                      >
                        {isVerifying ? 'Verifying...' : 'Verify Code'}
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={async () => {
                        console.log('Resending OTP for:', verificationEmail);
                        const result = await supabaseDb.resendOTP(verificationEmail);
                        if (result.error) {
                          console.error('Resend failed:', result.error);
                          toast.error('Resend Failed', { description: result.error });
                        } else {
                          console.log('Resend successful');
                          toast.success('Code Sent!', { description: 'A new 6-digit code has been sent to your email.' });
                        }
                      }}
                      className="text-blue-400 hover:text-blue-300 mt-2"
                    >
                      Resend Code
                    </Button>
                  </div>
                </div>
              ) : (
              <form onSubmit={handleSignUp} className="form">
                <div>
                  <Label htmlFor="signup-name" className="field-label">Full Name</Label>
                  <div className="input-wrapper">
                    <User className="input-icon" />
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="Full Names"
                      value={signupName}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSignupName(e.target.value)}
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="signup-email" className="field-label">Email Address</Label>
                  <div className="input-wrapper">
                    <Mail className="input-icon" />
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="name@sky266.com"
                      value={signupEmail}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSignupEmail(e.target.value)}
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="signup-password" className="field-label">Password</Label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" />
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="Create a password"
                      value={signupPassword}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSignupPassword(e.target.value)}
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="confirm-password" className="field-label">Confirm Password</Label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" />
                    <Input
                      id="confirm-password"
                      type="password"
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                      className="input"
                      required
                    />
                  </div>
                </div>

                <div className="role-group">
                  <Label className="field-label">Select Your Role</Label>
                  <RadioGroup value={role} onValueChange={(value: 'driver' | 'manager' | 'booking-agent') => setRole(value)}>
                    <div className={`role-card ${role === 'driver' ? 'selected' : ''}`}>
                      <RadioGroupItem value="driver" id="signup-driver" />
                      <Label htmlFor="signup-driver" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', cursor: 'pointer' }}>
                        <Truck className="role-icon" />
                        <span style={{ color: '#fff', fontSize: '0.95rem' }}>Driver</span>
                      </Label>
                    </div>

                    <div className={`role-card ${role === 'booking-agent' ? 'selected' : ''}`}>
                      <RadioGroupItem value="booking-agent" id="signup-booking" />
                      <Label htmlFor="signup-booking" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', cursor: 'pointer' }}>
                        <Headphones className="role-icon" />
                        <span style={{ color: '#fff', fontSize: '0.95rem' }}>Booking Agent</span>
                      </Label>
                    </div>

                    <div className={`role-card ${role === 'manager' ? 'selected' : ''}`}>
                      <RadioGroupItem value="manager" id="signup-manager" />
                      <Label htmlFor="signup-manager" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', cursor: 'pointer' }}>
                        <UserCog className="role-icon" />
                        <span style={{ color: '#fff', fontSize: '0.95rem' }}>Manager</span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <Button type="submit" disabled={isLoading} className="btn-primary">
                  {isLoading ? 'Creating account...' : 'Create Account'}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </form>
              )}
            </TabsContent>
          </Tabs>

          <p className="auth-footer">
            By continuing, you agree to Sky266's Terms of Service and Privacy Policy
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
