import React from 'react';
import { Badge } from '../../../shared/components';
import { useTranslatedList } from '../../../i18n';
import type { LeadStatus } from '../types';

const STATUS_TONES: Record<LeadStatus, 'green' | 'gold' | 'amber' | 'rose' | 'neutral'> = {
  NEW: 'gold',
  CONTACTED: 'amber',
  IN_PROGRESS: 'amber',
  CONVERTED: 'green',
  CLOSED: 'neutral',
};

export const LeadStatusBadge: React.FC<{ status: LeadStatus }> = ({ status }) => {
  const tr = useTranslatedList(['NEW', 'CONTACTED', 'IN PROGRESS', 'CONVERTED', 'CLOSED']);
  const label = status.replace('_', ' ');
  return <Badge tone={STATUS_TONES[status] || 'neutral'}>{tr(label)}</Badge>;
};
