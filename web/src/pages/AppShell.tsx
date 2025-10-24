import { Box, Button, Flex, Heading, Link as CLink } from '@chakra-ui/react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

export function AppShell() {
  const navigate = useNavigate();

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate('/');
  }

  return (
    <Flex direction="column" minH="100vh">
      <Flex as="header" p={4} borderBottomWidth="1px" align="center" justify="space-between">
        <Heading size="md">LassTime</Heading>
        <Flex gap={4} align="center">
          <CLink as={Link} to="/app/groups">Groups</CLink>
          <Button size="sm" onClick={handleSignOut}>Sign out</Button>
        </Flex>
      </Flex>
      <Box as="main" p={6} flex="1">
        <Outlet />
      </Box>
    </Flex>
  );
}


