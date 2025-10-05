import { useState, useEffect, useId } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Upload, X, Image } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CharacterImageUploadProps {
  onImageUpload: (url: string) => void;
  currentImage?: string;
  bucketName: string;
  maxFiles?: number;
}

export function CharacterImageUpload({ 
  onImageUpload, 
  currentImage, 
  bucketName,
  maxFiles = 1 
}: CharacterImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<string[]>(currentImage ? currentImage.split(',').filter(Boolean) : []);
  const { toast } = useToast();
  const inputId = useId();

  useEffect(() => {
    setImages(currentImage ? currentImage.split(',').filter(Boolean) : []);
  }, [currentImage]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > maxFiles) {
      toast({
        title: "Too many files",
        description: `You can only upload ${maxFiles} image(s)`,
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    const newImages: string[] = [];

    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          toast({
            title: "Invalid file type",
            description: "Please upload only image files",
            variant: "destructive"
          });
          continue;
        }

        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from(bucketName)
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from(bucketName)
          .getPublicUrl(fileName);

        newImages.push(publicUrl);
      }

      const updatedImages = [...images, ...newImages];
      setImages(updatedImages);
      onImageUpload(updatedImages.join(','));

      toast({
        title: "Success",
        description: "Image(s) uploaded successfully",
      });
    } catch (error) {
      console.error('Error uploading image:', error);
      toast({
        title: "Error",
        description: "Failed to upload image",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async (imageToRemove: string) => {
    const updatedImages = images.filter(img => img !== imageToRemove);
    setImages(updatedImages);
    onImageUpload(updatedImages.join(','));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {images.map((image, index) => (
          <Card key={index} className="relative group">
            <CardContent className="p-2">
              <img 
                src={image} 
                alt={`Upload ${index + 1}`}
                className="w-full h-32 object-cover rounded-md"
              />
              <Button
                variant="destructive"
                size="sm"
                className="absolute top-1 right-1 w-6 h-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => removeImage(image)}
              >
                <X className="w-3 h-3" />
              </Button>
            </CardContent>
          </Card>
        ))}
        
        {images.length < maxFiles && (
          <Card className="border-dashed border-2 border-muted-foreground/25 hover:border-primary/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center justify-center h-32 space-y-2">
              <Input
                type="file"
                accept="image/*"
                multiple={maxFiles > 1}
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
                id={`image-upload-${bucketName}-${inputId}`}
              />
              <label 
                htmlFor={`image-upload-${bucketName}-${inputId}`}
                className="cursor-pointer flex flex-col items-center space-y-2"
              >
                {uploading ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
                ) : (
                  <Upload className="w-6 h-6 text-muted-foreground" />
                )}
                <span className="text-sm text-muted-foreground text-center">
                  {uploading ? 'Uploading...' : 'Click to upload'}
                </span>
              </label>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}