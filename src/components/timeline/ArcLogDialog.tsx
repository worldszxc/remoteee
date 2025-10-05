import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ArcLogDialogProps {
  arcId: string;
  open: boolean;
  onClose: () => void;
}

export default function ArcLogDialog({ arcId, open, onClose }: ArcLogDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<Array<{ id: string; content: string; created_at: string; character?: { id: string; name: string } }>>([]);
  const [characters, setCharacters] = useState<Array<{ id: string; name: string }>>([]);
  const [characterId, setCharacterId] = useState<string>('');
  const [content, setContent] = useState<string>('');

  useEffect(() => {
    if (open) {
      loadLogs();
      loadCharacters();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const loadLogs = async () => {
    const { data, error } = await supabase
      .from('timeline_arc_logs')
      .select('id, content, created_at, character:characters(id, name)')
      .eq('arc_id', arcId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error(error);
      toast({ title: 'Error', description: 'Failed to load logs', variant: 'destructive' });
      return;
    }
    setLogs((data as any) || []);
  };

  const loadCharacters = async () => {
    const { data, error } = await supabase
      .from('characters')
      .select('id, name')
      .eq('approved', true)
      .order('name');
    if (error) return;
    setCharacters(data || []);
  };

  const submitLog = async () => {
    if (!characterId || !content.trim()) {
      toast({ title: 'Missing info', description: 'Select character and write what they did', variant: 'destructive' });
      return;
    }
    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user;
    const { error } = await supabase.from('timeline_arc_logs').insert({
      arc_id: arcId,
      character_id: characterId,
      user_id: user?.id,
      content,
    });
    setLoading(false);
    if (error) {
      console.error(error);
      toast({ title: 'Error', description: 'Failed to submit log', variant: 'destructive' });
      return;
    }
    setContent('');
    setCharacterId('');
    await loadLogs();
    toast({ title: 'Logged', description: 'Your character participation has been recorded.' });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Arc Participation</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-2">
            <Label>Your Character</Label>
            <Select value={characterId} onValueChange={setCharacterId}>
              <SelectTrigger>
                <SelectValue placeholder="Select your character" />
              </SelectTrigger>
              <SelectContent>
                {characters.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>What did they do?</Label>
            <Textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Describe your character's actions in this arc..." />
          </div>

          <div className="flex justify-end">
            <Button onClick={submitLog} disabled={loading}>{loading ? 'Submitting...' : 'Submit Log'}</Button>
          </div>

          <div className="space-y-3">
            <h4 className="font-semibold">Recent Logs</h4>
            <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {logs.map((log) => (
                <li key={log.id} className="p-3 rounded-lg bg-muted/30 border border-border/50">
                  <div className="text-sm text-muted-foreground">{new Date(log.created_at).toLocaleString()}</div>
                  <div className="font-medium">{log.character?.name}</div>
                  <div className="text-sm whitespace-pre-wrap">{log.content}</div>
                </li>
              ))}
              {logs.length === 0 && (
                <li className="text-sm text-muted-foreground">No logs yet.</li>
              )}
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
