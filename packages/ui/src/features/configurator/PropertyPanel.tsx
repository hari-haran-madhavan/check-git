import type { ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  doorsOnPartition,
  findDoor,
  findPartition,
  partitionLength,
  removeDoor,
  removePartition,
  setPartitionLength,
  updateDoor,
  updatePartition,
  validateDocument,
  type DesignDocument,
  type Door,
  type Partition,
} from '@configurator/shared';
import { formatMetres, formatMm } from '../../lib/format';
import { commitResult, useEditor } from './editor-store';
import { NumberField } from './NumberField';

export function PropertyPanel() {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);

  const partition = selection?.kind === 'partition' ? findPartition(doc, selection.id) : undefined;
  const door = selection?.kind === 'door' ? findDoor(doc, selection.id) : undefined;

  return (
    <Box
      component="aside"
      aria-label="Properties"
      sx={{ width: 300, flexShrink: 0, borderLeft: 1, borderColor: 'divider', bgcolor: 'background.paper', overflowY: 'auto' }}
    >
      {partition ? (
        <PartitionProperties doc={doc} partition={partition} />
      ) : door ? (
        <DoorProperties doc={doc} door={door} />
      ) : (
        <DesignSummary doc={doc} />
      )}
    </Box>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ p: 2 }}>
      <Typography
        component="h2"
        variant="overline"
        color="text.secondary"
        sx={{ fontWeight: 600, letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 1 }}
      >
        <Box component="span" aria-hidden sx={{ width: 12, height: 3, borderRadius: 1, bgcolor: 'primary.light' }} />
        {title}
      </Typography>
      <Stack spacing={1.5} sx={{ mt: 1 }}>
        {children}
      </Stack>
    </Box>
  );
}

function PartitionProperties({ doc, partition }: { doc: DesignDocument; partition: Partition }) {
  const select = useEditor((s) => s.select);
  const commit = useEditor((s) => s.commit);
  const doors = doorsOnPartition(doc, partition.id);
  const id = partition.id;

  return (
    <>
      <Section title="Partition">
        <NumberField
          label="Length"
          min={1}
          value={partitionLength(partition)}
          onCommit={(v) => commitResult(setPartitionLength(doc, id, v))}
        />
        <NumberField
          label="Height"
          min={1}
          value={partition.height}
          onCommit={(v) => commitResult(updatePartition(doc, id, { height: v }))}
        />
        <Stack direction="row" spacing={1}>
          <NumberField
            label="Start X"
            value={partition.start.x}
            onCommit={(v) => commitResult(updatePartition(doc, id, { start: { ...partition.start, x: v } }))}
          />
          <NumberField
            label="Start Y"
            value={partition.start.y}
            onCommit={(v) => commitResult(updatePartition(doc, id, { start: { ...partition.start, y: v } }))}
          />
        </Stack>
        <Stack direction="row" spacing={1}>
          <NumberField
            label="End X"
            value={partition.end.x}
            onCommit={(v) => commitResult(updatePartition(doc, id, { end: { ...partition.end, x: v } }))}
          />
          <NumberField
            label="End Y"
            value={partition.end.y}
            onCommit={(v) => commitResult(updatePartition(doc, id, { end: { ...partition.end, y: v } }))}
          />
        </Stack>
      </Section>
      <Divider />
      <Section title={`Doors (${doors.length})`}>
        {doors.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Use the door tool to insert a door on this partition.
          </Typography>
        ) : (
          <List dense disablePadding>
            {doors.map((d) => (
              <ListItemButton key={d.id} onClick={() => select({ kind: 'door', id: d.id })}>
                <ListItemText primary={`${formatMm(d.width)} × ${formatMm(d.height)}`} secondary={`at ${formatMm(d.offset)}`} />
              </ListItemButton>
            ))}
          </List>
        )}
      </Section>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Button
          color="error"
          startIcon={<DeleteIcon />}
          onClick={() => {
            commit(removePartition(doc, id));
            select(null);
          }}
        >
          Delete partition{doors.length > 0 ? ` and ${doors.length} door(s)` : ''}
        </Button>
      </Box>
    </>
  );
}

function DoorProperties({ doc, door }: { doc: DesignDocument; door: Door }) {
  const select = useEditor((s) => s.select);
  const commit = useEditor((s) => s.commit);
  const id = door.id;

  return (
    <>
      <Section title="Door">
        <NumberField
          label="Offset from partition start"
          min={0}
          value={door.offset}
          onCommit={(v) => commitResult(updateDoor(doc, id, { offset: v }))}
        />
        <NumberField label="Width" min={1} value={door.width} onCommit={(v) => commitResult(updateDoor(doc, id, { width: v }))} />
        <NumberField label="Height" min={1} value={door.height} onCommit={(v) => commitResult(updateDoor(doc, id, { height: v }))} />
        <Button size="small" sx={{ alignSelf: 'start' }} onClick={() => select({ kind: 'partition', id: door.partitionId })}>
          Select host partition
        </Button>
      </Section>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Button
          color="error"
          startIcon={<DeleteIcon />}
          onClick={() => {
            commit(removeDoor(doc, id));
            select(null);
          }}
        >
          Delete door
        </Button>
      </Box>
    </>
  );
}

function DesignSummary({ doc }: { doc: DesignDocument }) {
  const select = useEditor((s) => s.select);
  const totalLength = doc.partitions.reduce((sum, p) => sum + partitionLength(p), 0);
  const issues = validateDocument(doc);

  return (
    <>
      <Section title="Design">
        <Row label="Partitions" value={String(doc.partitions.length)} />
        <Row label="Total partition length" value={formatMetres(totalLength)} />
        <Row label="Doors" value={String(doc.doors.length)} />
      </Section>
      <Divider />
      <Section title={`Issues (${issues.length})`}>
        {issues.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No issues found.
          </Typography>
        ) : (
          issues.map((issue, i) => (
            // Clickable issue cards are also keyboard operable (Enter/Space) and announced as buttons.
            <Alert
              key={i}
              severity={issue.severity}
              role="button"
              tabIndex={0}
              aria-label={`${issue.message} Select the affected item.`}
              onClick={() => select(issue.ref)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  select(issue.ref);
                }
              }}
              sx={{ cursor: 'pointer' }}
            >
              {issue.message}
            </Alert>
          ))
        )}
      </Section>
      <Divider />
      <Section title="Bill of materials">
        <Typography variant="body2" color="text.secondary">
          The BOM will show here once the rules engine is connected.
        </Typography>
      </Section>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" justifyContent="space-between">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600}>
        {value}
      </Typography>
    </Stack>
  );
}
