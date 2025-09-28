import React, { forwardRef } from 'react';

interface FileUploadProps {
  onFileSelect: (files: File[]) => void;
  accept?: string;
}

const FileUpload = forwardRef<HTMLInputElement, FileUploadProps>(
  ({ onFileSelect, accept }, ref) => {
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        onFileSelect(files);
      }
      // Reset the input value to allow selecting the same file again
      e.target.value = '';
    };

    return (
      <input
        ref={ref}
        type="file"
        multiple
        accept={accept}
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
    );
  }
);

FileUpload.displayName = 'FileUpload';

export default FileUpload;