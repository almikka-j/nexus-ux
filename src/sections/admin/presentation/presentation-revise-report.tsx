'use client';

import { useState } from 'react';

import Menu from '@mui/material/Menu';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';

import { useAdmin } from 'src/auth/admin-context';

import { Iconify } from 'src/components/iconify';
import { outlinedNavyButtonSx } from 'src/components/admin-ui';

import { BankLoansModal } from '../bank-loans-modal';
import { BankStatementModal } from '../bank-statement-modal';
import { FinancialStatementModal } from '../financial-statement-modal';
import { FinancialHighlightsModal } from '../financial-highlights-modal';

// Revise Financial Evaluation Report (docs/215-presentation.md, 2026-11-26): during the
// presentation the presenter can correct the Financial Evaluation report — the dropdown
// lists its parts and opens the same
// edit modal the Financial Evaluation page uses (changes save there, so every report
// that reads them shows the revision). One Bank Statement entry per statement.

type Tool = 'financialStatement' | 'financialHighlights' | 'bankLoans' | { statementId: string };

const menuIconSx = { mr: 1.25, color: '#5A6273' };

export function PresentationReviseReport() {
  const { review } = useAdmin();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const statements = review.bankStatements;

  const open = (next: Tool) => {
    setAnchor(null);
    setTool(next);
  };
  const close = () => setTool(null);
  const statementLabel = (index: number) => {
    const statement = statements[index];
    const bank = statement.depositoryBank.trim();
    const tail = statement.accountNumber.replace(/\D/g, '').slice(-4);
    const name = [bank, tail && `••${tail}`].filter(Boolean).join(' ');
    return statements.length > 1 ? `Bank Statement — ${name || `Statement ${index + 1}`}` : 'Bank Statement';
  };

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        onClick={(event) => setAnchor(event.currentTarget)}
        startIcon={<Iconify icon="solar:pen-new-square-bold-duotone" width={16} />}
        endIcon={<Iconify icon="eva:arrow-ios-downward-fill" width={14} />}
        sx={{ ...outlinedNavyButtonSx, px: 1.5, py: 0.5, fontSize: 12.5 }}
      >
        Revise Financial Evaluation Report
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 0.5, minWidth: 220, borderRadius: '10px' } } }}
      >
        <MenuItem onClick={() => open('financialStatement')} sx={{ fontSize: 13.5 }}>
          <Iconify icon="solar:document-text-bold-duotone" width={17} sx={menuIconSx} />
          Financial Statement
        </MenuItem>
        <MenuItem onClick={() => open('financialHighlights')} sx={{ fontSize: 13.5 }}>
          <Iconify icon="solar:chart-2-bold-duotone" width={17} sx={menuIconSx} />
          Financial Highlights
        </MenuItem>
        <MenuItem onClick={() => open('bankLoans')} sx={{ fontSize: 13.5 }}>
          <Iconify icon="solar:card-bold-duotone" width={17} sx={menuIconSx} />
          Bank Loans
        </MenuItem>
        {statements.length ? (
          statements.map((statement, index) => (
            <MenuItem key={statement.id} onClick={() => open({ statementId: statement.id })} sx={{ fontSize: 13.5 }}>
              <Iconify icon="solar:wallet-money-bold-duotone" width={17} sx={menuIconSx} />
              {statementLabel(index)}
            </MenuItem>
          ))
        ) : (
          <MenuItem disabled sx={{ fontSize: 13.5 }}>
            <Iconify icon="solar:wallet-money-bold-duotone" width={17} sx={menuIconSx} />
            Bank Statement (none added yet)
          </MenuItem>
        )}
      </Menu>

      <FinancialStatementModal open={tool === 'financialStatement'} onClose={close} />
      <FinancialHighlightsModal open={tool === 'financialHighlights'} onClose={close} />
      <BankLoansModal open={tool === 'bankLoans'} onClose={close} />
      <BankStatementModal open={!!tool && typeof tool === 'object'} statementId={tool && typeof tool === 'object' ? tool.statementId : null} onClose={close} />
    </>
  );
}
