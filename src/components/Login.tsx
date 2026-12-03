import { supabase } from '../supabase';
import { useFeedback } from '../feedback/FeedbackContext';

export default function Login() {
  const { toast } = useFeedback();

  const handleGoogleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          // This automatically detects the current URL (localhost or vercel)
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (error) {
      toast('Error logging in with Google', 'error');
      console.error(error);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] p-4">
      <div className="w-full max-w-sm bg-surface border border-line rounded-xl p-6 space-y-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-ink">Welcome Back! 👋</h1>
          <p className="text-muted text-sm mt-1">
            Sign in to track your gains
          </p>
        </div>

        <button
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center space-x-2 bg-white hover:bg-gray-100 text-gray-800 font-medium py-3 rounded-lg transition-colors"
        >
          <img
            src="https://www.svgrepo.com/show/475656/google-color.svg"
            alt="Google"
            className="w-5 h-5"
          />
          <span>Continue with Google</span>
        </button>
      </div>
    </div>
  );
}
