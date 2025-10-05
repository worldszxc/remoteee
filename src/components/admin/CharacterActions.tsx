import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface CharacterActionsProps {
  characterId: string;
  characterName: string;
  onDelete: () => void;
}

export function CharacterActions({ characterId, characterName, onDelete }: CharacterActionsProps) {
  const { toast } = useToast();

  const handleDelete = async () => {
    try {
      const { data: character } = await supabase
        .from('characters')
        .select('name, user_id')
        .eq('id', characterId)
        .single();

      const { error } = await supabase
        .from('characters')
        .delete()
        .eq('id', characterId);

      if (error) throw error;

      if (character) {
        await supabase.functions.invoke('discord-character-notification', {
          body: {
            characterId,
            userId: character.user_id,
            characterName: character.name,
            isDeleted: true
          }
        });
      }

      toast({
        title: "Character Deleted",
        description: "Character has been deleted successfully",
      });

      onDelete();
    } catch (error) {
      console.error('Error deleting character:', error);
      toast({
        title: "Error",
        description: "Failed to delete character",
        variant: "destructive"
      });
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
          <Trash2 className="w-4 h-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Character?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete {characterName} and associated Discord resources. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
