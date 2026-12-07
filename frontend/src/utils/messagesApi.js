import api from '../api';

/**
 * Call the admin messages API using /api/contact/admin/messages first (present on
 * both legacy and updated backends), falling back to /api/admin/messages only on 404.
 * Prevents spurious 404 errors in the browser console during rolling backend deploys.
 */
export async function requestMessagesEndpoint(method, suffix = '') {
  try {
    return await api[method](`/api/contact/admin/messages${suffix}`);
  } catch (err) {
    if (err.response?.status === 404) {
      return await api[method](`/api/admin/messages${suffix}`);
    }
    throw err;
  }
}
