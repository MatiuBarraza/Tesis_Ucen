/**
 * EcoVista · Barrel de primitivos UI v2.0
 * Sistema: .interface-design/system.md
 *
 * Imports:
 *   import { Button, Card, KPI } from '@/components/ui';
 */

// Action
export { default as Button } from './Button';

// Container
export { default as Card, CardHeader, CardTitle, CardSubtitle, CardFooter } from './Card';

// Forms
export { default as Input } from './Input';
export { default as Textarea } from './Textarea';
export { default as Select } from './Select';

// Identity / tags
export { default as Badge } from './Badge';
export { default as Pill, PillGroup } from './Pill';
export { default as Avatar } from './Avatar';

// States
export { default as EmptyState } from './EmptyState';
export { default as ErrorState } from './ErrorState';
export { default as Skeleton, SkeletonCard, SkeletonKPI, SkeletonRow } from './Skeleton';
export { default as Loader } from './Loader';

// Overlay
export { default as Tooltip } from './Tooltip';
export { default as Dropdown } from './Dropdown';
export { default as Modal } from './Modal';
export { default as Drawer } from './Drawer';

// Navigation
export { default as Tabs } from './Tabs';
export { default as Breadcrumb } from './Breadcrumb';

// Data
export { default as KPI } from './KPI';
export { default as KPIGrid } from './KPIGrid';
export { default as KpiSparkline } from './KpiSparkline';
export { default as Table } from './Table';
export { default as DateRangePicker } from './DateRangePicker';
export { default as Progress } from './Progress';
export { default as Timeline } from './Timeline';
export { default as StatusIcon } from './StatusIcon';

// Existentes v1.x (mantenidos por compat)
export { default as PageShell } from './PageShell';
export { default as MetricValue } from './MetricValue';
export { default as UplinkAgeChip } from './UplinkAgeChip';
export { default as UplinkPulse } from './UplinkPulse';
export { default as InstrumentRegleta } from './InstrumentRegleta';
export { default as EcoViewShell } from './EcoViewShell';
export { default as AnimatedCard } from './AnimatedCard';
export { default as ConfirmDialog } from './ConfirmDialog';
export { default as DashboardSkeleton } from './DashboardSkeleton';
export { default as ErrorBoundary } from './ErrorBoundary';
export { default as OnboardingButton } from './OnboardingButton';
export { default as PageTransition } from './PageTransition';
export { default as Toast } from './Toast';
export { default as ViewSkeleton } from './ViewSkeleton';

// Icon registry
export { Icon } from './Icon';
