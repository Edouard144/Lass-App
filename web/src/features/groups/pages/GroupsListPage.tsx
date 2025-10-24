import { Box, Button, Card, FormControl, FormLabel, Heading, Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, ModalOverlay, SimpleGrid, Stack, Text, useDisclosure, useToast } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabaseClient';

type Group = {
  id: string;
  name: string;
  description: string | null;
};

export function GroupsListPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('groups')
        .select('id, name, description')
        .limit(20);
      setGroups(data ?? []);
    }
    load();
  }, []);

  async function handleCreateGroup() {
    setCreating(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) {
      setCreating(false);
      toast({ status: 'error', title: 'Not signed in' });
      return;
    }

    const { data: created, error } = await supabase
      .from('groups')
      .insert({ owner_id: userId, name, description })
      .select('id, name, description')
      .single();

    if (error) {
      setCreating(false);
      toast({ status: 'error', title: 'Create failed', description: error.message });
      return;
    }

    // Add creator as admin member
    await supabase
      .from('group_members')
      .insert({ group_id: created.id, user_id: userId, role: 'admin' });

    setGroups((prev) => [created, ...prev]);
    setName('');
    setDescription('');
    setCreating(false);
    onClose();
    toast({ status: 'success', title: 'Group created' });
  }

  return (
    <Stack gap={4}>
      <Heading size="md">Your Groups</Heading>
      <Button colorScheme="teal" alignSelf="start" onClick={onOpen}>Create Group</Button>
      {groups.length === 0 ? (
        <Text color="gray.600">No groups yet.</Text>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
          {groups.map((g) => (
            <Card key={g.id} p={4}>
              <Heading size="sm">{g.name}</Heading>
              {g.description && <Box mt={2}><Text>{g.description}</Text></Box>}
            </Card>
          ))}
        </SimpleGrid>
      )}

      <Modal isOpen={isOpen} onClose={onClose} isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create Group</ModalHeader>
          <ModalBody>
            <Stack gap={3}>
              <FormControl isRequired>
                <FormLabel>Name</FormLabel>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </FormControl>
              <FormControl>
                <FormLabel>Description</FormLabel>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </FormControl>
            </Stack>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button colorScheme="teal" isLoading={creating} onClick={handleCreateGroup}>Create</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}


