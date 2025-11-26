// src/components/AuthCallback.tsx
import { useEffect, useState } from 'react';
import { supabaseClient } from '../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { Button } from './ui/button';

interface AuthCallbackProps {
  onVerificationComplete: (success: boolean) => void;
}

export default function AuthCallback({ onVerificationComplete }: AuthCallbackProps) {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        if (!supabaseClient) {
          setStatus('error');
          setMessage('Authentication service not available');
          return;
        }

        const { data, error } = await supabaseClient.auth.getSession();
        
        if (error) {
          setStatus('error');
          setMessage(error.message);
          return;
        }

        if (data.session?.user) {
          // User is verified and logged in
          const user = data.session.user;
          
          // Create or update profile
          try {
            await supabaseClient
              .from('profiles')
              .upsert({
                id: user.id,
                name: user.user_metadata?.name || 'User',
                role: user.user_metadata?.role || 'driver',
                email: user.email,
                department: user.user_metadata?.department || 'Operations',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });

            // Initialize training progress
            await supabaseClient
              .from('training_progress')
              .upsert({
                user_id: user.id,
                videos_completed: 0,
                total_videos: 16,
                quizzes_passed: 0,
                total_quizzes: 10,
                overall_progress: 0,
                certificates_earned: 0,
                last_updated: new Date().toISOString()
              });
          } catch (profileError) {
            console.warn('Profile creation failed (using fallback):', profileError);
          }

          setStatus('success');
          setMessage('Email verified successfully! You can now sign in.');
          
          setTimeout(() => {
            onVerificationComplete(true);
          }, 2000);
        } else {
          setStatus('error');
          setMessage('Verification failed. Please try again.');
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        setStatus('error');
        setMessage('An unexpected error occurred during verification.');
      }
    };

    handleAuthCallback();
  }, [onVerificationComplete]);

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-gray-900 border-gray-800">
        <CardHeader className="text-center">
          <CardTitle className="text-white">Email Verification</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          {status === 'loading' && (
            <>
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto" />
              <p className="text-gray-400">Verifying your email...</p>
            </>
          )}
          
          {status === 'success' && (
            <>
              <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
              <p className="text-green-400">{message}</p>
              <p className="text-gray-400 text-sm">Redirecting to login...</p>
            </>
          )}
          
          {status === 'error' && (
            <>
              <XCircle className="w-12 h-12 text-red-500 mx-auto" />
              <p className="text-red-400">{message}</p>
              <Button 
                onClick={() => onVerificationComplete(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Back to Login
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}