import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function OAuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    const token = searchParams.get('token');
    const provider = searchParams.get('provider');
    const error = searchParams.get('error');

    if (error) {
      toast({
        title: "Authentication failed",
        description: `Failed to authenticate with ${provider}. Please try again.`,
        variant: "destructive",
      });
      navigate('/signin');
      return;
    }

    if (token) {
      // Store the token and user info
      localStorage.setItem('userToken', token);
      localStorage.setItem('authProvider', provider || 'oauth');

      // Fetch user details with the token if needed
      // For now, we'll redirect to dashboard

      toast({
        title: "Welcome!",
        description: `Successfully signed in with ${provider === 'google' ? 'Google' : 'X (Twitter)'}`,
      });

      navigate('/trade');
    } else {
      // No token found, redirect to sign in
      navigate('/signin');
    }
  }, [navigate, searchParams, toast]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-10 h-10 text-white" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-white mb-2">Authenticating...</h2>
        <p className="text-gray-400">Please wait while we complete your sign in</p>

        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
          className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full mx-auto mt-6"
        />
      </motion.div>
    </div>
  );
}
