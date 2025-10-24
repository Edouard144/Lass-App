import { Box, Button, Heading, Input, Stack, Text } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useNavigate } from 'react-router-dom';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // If already signed in, jump to app
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate('/app/groups');
    });
  }, [navigate]);

  async function handleSignIn() {
    setLoading(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    navigate('/app/groups');
  }

  async function handleSignUp() {
    setLoading(true);
    setError(null);
    const { error: signUpError } = await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    navigate('/app/groups');
  }

  return (
    <Box maxW="md" mx="auto" mt={24} p={8} borderWidth="1px" borderRadius="lg">
      <Stack spacing={4}>
        <Heading size="md">Sign in</Heading>
        <Input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <Text color="red.500">{error}</Text>}
        <Button isLoading={loading} colorScheme="teal" onClick={handleSignIn}>Sign in</Button>
        <Button isLoading={loading} onClick={handleSignUp}>Sign up</Button>
      </Stack>
    </Box>
  );
}


