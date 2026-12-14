import { useState } from "react";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Table, TableBody,
  TableCell, TableHead, TableRow, Typography,
} from "@mui/material";
import { gql } from "@apollo/client";
import { useMutation } from "@apollo/client/react";
import { toast } from "react-toastify";

const BULK_CREDIT = gql`
  mutation BulkCredit($csv: String!, $dryRun: Boolean!) {
    bulkCredit(csv: $csv, dryRun: $dryRun) {
      valid
      applied
      errors
      recipients {
        email
        amountCents
        reasons
        newAccount
      }
    }
  }
`;

interface BulkCreditResult {
  valid: boolean;
  applied: boolean;
  errors: string[];
  recipients: { email: string; amountCents: number; reasons: string[]; newAccount: boolean }[];
}

const SAMPLE_CSV = "email,amount,reason\nstudent@example.com,5.00,Class lab fee\n";

const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

interface BulkCreditDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function BulkCreditDialog({ open, onClose }: BulkCreditDialogProps) {
  const [csv, setCsv] = useState<string>();
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<BulkCreditResult>();
  const [run, { loading }] = useMutation<{ bulkCredit: BulkCreditResult }>(BULK_CREDIT);

  const reset = () => { setCsv(undefined); setFileName(""); setPreview(undefined); };
  const close = () => { reset(); onClose(); };

  const submit = (text: string, dryRun: boolean) => {
    run({ variables: { csv: text, dryRun } })
      .then((res) => {
        const result = res.data?.bulkCredit;
        if (!result) return;
        if (result.applied) {
          toast.success(`Credited ${result.recipients.length} people`);
          close();
        } else {
          setPreview(result);
        }
      })
      .catch((err) => toast.error(err.message));
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setCsv(text);
    setFileName(file.name);
    setPreview(undefined);
    submit(text, true);
  };

  const downloadSample = () => {
    const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "bulk-credit-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const total = preview?.recipients.reduce((sum, r) => sum + r.amountCents, 0) ?? 0;
  const newCount = preview?.recipients.filter((r) => r.newAccount).length ?? 0;

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="md">
      <DialogTitle>Bulk Credit</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography variant="body2">
            Upload a CSV where each line is <code>email, amount, reason</code>. If any line is invalid the
            whole upload is rejected. Emails without an account get an unclaimed account and a
            &quot;credits pending&quot; email.
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <Button variant="outlined" component="label">
              Choose CSV
              <input hidden type="file" accept=".csv,text/csv" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
            </Button>
            <Button onClick={downloadSample}>Download sample</Button>
            <Typography variant="caption">{fileName}</Typography>
          </Stack>

          {preview && preview.errors.length > 0 && (
            <Alert severity="error">
              <Typography fontWeight={500}>Nothing was credited. Fix these and upload again:</Typography>
              <ul style={{ margin: 0 }}>
                {preview.errors.slice(0, 50).map((e, i) => <li key={i}>{e}</li>)}
              </ul>
              {preview.errors.length > 50 && <Typography variant="caption">…and {preview.errors.length - 50} more</Typography>}
            </Alert>
          )}

          {preview && preview.valid && (
            <>
              <Alert severity="info">
                {preview.recipients.length} people will be credited {dollars(total)} in total.
                {newCount > 0 && ` ${newCount} don't have an account yet and will get an unclaimed one.`}
              </Alert>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Email</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell>Account</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {preview.recipients.slice(0, 200).map((r) => (
                    <TableRow key={r.email}>
                      <TableCell>{r.email}</TableCell>
                      <TableCell align="right">{dollars(r.amountCents)}</TableCell>
                      <TableCell>{r.reasons.join("; ")}</TableCell>
                      <TableCell>{r.newAccount ? "New (unclaimed)" : "Existing"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {preview.recipients.length > 200 && <Typography variant="caption">Showing the first 200 of {preview.recipients.length}</Typography>}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="contained"
          disabled={loading || !csv || !preview?.valid}
          onClick={() => csv && submit(csv, false)}
        >
          Credit {preview?.valid ? preview.recipients.length : ""} People
        </Button>
      </DialogActions>
    </Dialog>
  );
}
