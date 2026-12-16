import toast from 'react-hot-toast';

/**
 * Typed notifications. `success` and `error` pass straight through to react-hot-toast so the
 * existing call sites keep working; `warning` and `info` add the two variants it lacks.
 * Duplicate messages that are on screen at the same time are collapsed by <AppToaster />.
 */
export const TOAST_DURATION = { success: 3500, error: 6000, warning: 5200, info: 4200 };

export const notify = {
  success: (message, options) => toast.success(message, { duration: TOAST_DURATION.success, ...options }),
  error: (message, options) => toast.error(message, { duration: TOAST_DURATION.error, ...options }),
  warning: (message, options) => toast(message, { className: 'warning', duration: TOAST_DURATION.warning, ...options }),
  info: (message, options) => toast(message, { className: 'info', duration: TOAST_DURATION.info, ...options }),
  dismiss: (id) => toast.dismiss(id),
};
