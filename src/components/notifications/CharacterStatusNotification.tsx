import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { Character } from '@/types/database';

export function CharacterStatusNotification() {
  const { user } = useAuth();
  const [character, setCharacter] = useState<Character | null>(null);
  const [showNotification, setShowNotification] = useState(false);

  useEffect(() => {
    if (!user) return;

    const checkCharacterStatus = async () => {
      try {
        // Get the most recently updated character for this user
        const { data, error } = await supabase
          .from('characters')
          .select('*')
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(1);

        if (error) throw error;

        if (data && data.length > 0) {
          const latestCharacter = data[0] as Character;
          
          // Check if we've already shown notification for this character
          const lastShownId = localStorage.getItem('lastShownCharacterId');
          const lastShownTime = localStorage.getItem('lastShownTime');
          
          const characterUpdatedAt = new Date(latestCharacter.updated_at).getTime();
          const lastLogin = lastShownTime ? parseInt(lastShownTime) : 0;
          
          // Show notification if character was reviewed after last shown time
          if (latestCharacter.reviewed_at && 
              characterUpdatedAt > lastLogin && 
              lastShownId !== latestCharacter.id) {
            setCharacter(latestCharacter);
            setShowNotification(true);
          }
        }
      } catch (error) {
        console.error('Error checking character status:', error);
      }
    };

    // Check on mount and when user changes
    checkCharacterStatus();
  }, [user]);

  const handleClose = () => {
    if (character) {
      localStorage.setItem('lastShownCharacterId', character.id);
      localStorage.setItem('lastShownTime', Date.now().toString());
    }
    setShowNotification(false);
  };

  const handleEditCharacter = () => {
    // Navigate to characters page to edit
    window.location.href = '/submit-oc';
    handleClose();
  };

  const handleDeleteCharacter = async () => {
    if (!character) return;
    
    try {
      const { error } = await supabase
        .from('characters')
        .delete()
        .eq('id', character.id);

      if (error) throw error;
      
      handleClose();
    } catch (error) {
      console.error('Error deleting character:', error);
    }
  };

  if (!character || !showNotification) return null;

  const getStatusIcon = () => {
    if (character.approved) {
      return <CheckCircle className="w-8 h-8 text-secondary" />;
    } else if (character.rejection_reason) {
      return <XCircle className="w-8 h-8 text-destructive" />;
    }
    return <Clock className="w-8 h-8 text-yellow-500" />;
  };

  const getStatusColor = () => {
    if (character.approved) return 'text-secondary';
    if (character.rejection_reason) return 'text-destructive';
    return 'text-yellow-500';
  };

  const getStatusText = () => {
    if (character.approved) return 'APPROVED';
    if (character.rejection_reason) return 'REJECTED';
    return 'PENDING REVIEW';
  };

  return (
    <Dialog open={showNotification} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center space-y-4">
          <div className="flex justify-center">
            {getStatusIcon()}
          </div>
          <DialogTitle className="text-2xl">
            Character Review Update
          </DialogTitle>
          <DialogDescription className="space-y-4">
            <div className="text-center">
              <p className="text-lg font-semibold mb-2">{character.name}</p>
              <Badge className={`${getStatusColor()} bg-transparent border-current`}>
                {getStatusText()}
              </Badge>
            </div>
            
            {character.approved && (
              <div className="bg-secondary/10 border border-secondary/20 rounded-lg p-4">
                <p className="text-secondary font-semibold mb-2">Congratulations!</p>
                <p className="text-sm text-muted-foreground">
                  Your character has been approved and is now live in the universe. 
                  Other players can now see and interact with your character.
                </p>
              </div>
            )}
            
            {character.rejection_reason && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <p className="text-destructive font-semibold mb-2">Review Needed</p>
                <p className="text-sm text-muted-foreground mb-3">
                  Your character submission needs some adjustments:
                </p>
                <p className="text-sm bg-background/50 p-2 rounded border mb-3">
                  {character.rejection_reason}
                </p>
                <div className="flex gap-2">
                  <Button onClick={handleEditCharacter} variant="outline" size="sm" className="flex-1">
                    Edit Submission
                  </Button>
                  <Button onClick={handleDeleteCharacter} variant="destructive" size="sm" className="flex-1">
                    Delete Submission
                  </Button>
                </div>
              </div>
            )}
            
            {character.admin_notes && (
              <div className="bg-muted/20 border border-border/50 rounded-lg p-4">
                <p className="font-semibold mb-2">Admin Notes:</p>
                <p className="text-sm text-muted-foreground">
                  {character.admin_notes}
                </p>
              </div>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex justify-center pt-4">
          <Button onClick={handleClose} className="bg-gradient-to-r from-primary to-energy">
            Got it!
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}