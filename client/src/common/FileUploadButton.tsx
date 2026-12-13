import { Button, ButtonOwnProps, styled, SxProps } from "@mui/material";
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { toast } from "react-toastify";
import { useState } from "react";
import ImageCropDialog from "./ImageCropDialog";

const VisuallyHiddenInput = styled('input')({
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  overflow: 'hidden',
  position: 'absolute',
  bottom: 0,
  left: 0,
  whiteSpace: 'nowrap',
  width: 1,
});

interface FileUploadProps {
  color?: ButtonOwnProps["color"];
  variant?: ButtonOwnProps["variant"];
  text?: string;
  onUpload: (name: string) => void;
  /** Upload endpoint; defaults to the general staff upload that also accepts PDFs */
  endpoint?: string;
  /** File picker filter, e.g. "image/*" */
  accept?: string;
  unsupportedMessage?: string;
  width?: string;
  sx?: SxProps;
  /** When set, images are cropped to this width / height ratio before upload (GIFs and non-images upload unchanged) */
  cropAspect?: number;
  /** Approximate display width in pixels, used for the low-resolution warning in the cropper */
  displayWidth?: number;
  /** Show a circular crop window (for images displayed in a circle) */
  cropRound?: boolean;
}

export default function FileUploadButton(props: FileUploadProps) {

  const [cropFile, setCropFile] = useState<File | null>(null);

  function handleSelected(files: FileList | null) {
    if (files === null || files.length < 1) {
      return;
    }
    const file = files[0];
    if (props.cropAspect !== undefined && file.type.startsWith("image/") && file.type !== "image/gif") {
      setCropFile(file);
      return;
    }
    void handleUpload(file);
  }

  async function handleUpload(file: Blob) {
    const response = await fetch(import.meta.env.VITE_ORIGIN + (props.endpoint ?? "/api/uploads/web-content"), {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream"
      },
      body: new Uint8Array(await file.arrayBuffer())
    });

    if (response.status !== 201) {
      toast.error(`Failed to upload file: ${response.status === 415 ? (props.unsupportedMessage ?? "unsupported file type (use PNG, JPEG, GIF, WebP or PDF)") : response.status === 413 ? "file is too large" : `Code ${response.status}`}`, {
        position: "bottom-left",
      });
      return;
    } else {
      toast.success("File Uploaded", {
        position: "bottom-left",
      });
    }

    props.onUpload(await response.text());
  }

  return (
    <>
    <Button
      color={props.color}
      component="label"
      role={undefined}
      variant={props.variant}
      tabIndex={-1}
      startIcon={<CloudUploadIcon />}
      sx={{
        width: props.width,
        ...props.sx
      }}
    >
      {props.text ?? "Upload files"}
      <VisuallyHiddenInput
        type="file"
        accept={props.accept}
        onChange={(event) => {
          handleSelected(event.target.files);
          event.target.value = "";
        }}
        multiple={false}
      />
    </Button>
    {cropFile && props.cropAspect !== undefined && (
      <ImageCropDialog
        file={cropFile}
        aspect={props.cropAspect}
        displayWidth={props.displayWidth}
        round={props.cropRound}
        onCancel={() => setCropFile(null)}
        onConfirm={(blob) => { setCropFile(null); void handleUpload(blob); }}
      />
    )}
    </>
  )
}