// frontend/src/admin/features/bookRequests/bookRequestsApiSlice.js
import { apiSlice } from '../../../app/api/apiSlice';

export const bookRequestsApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getBookRequests: builder.query({
            query: ({ page, limit, search }) => ({
                // ✅ FIX path: must include /api
                url: `/api/admin/book-requests?page=${page}&limit=${limit}&search=${encodeURIComponent(search || '')}`,
            }),
        }),

        // Admin writes the message; the server wraps it in the branded
        // template, sends it and logs it (Email Logs → type BookRequestReply).
        sendBookRequestEmail: builder.mutation({
            query: ({ id, subject, message, lang }) => ({
                url: `/api/admin/book-requests/${id}/email`,
                method: 'POST',
                body: { subject, message, lang },
            }),
        }),
    }),
    overrideExisting: true, // optional but safe for HMR
});

// ✅ Explicit export of the generated hooks:
export const useGetBookRequestsQuery =
    bookRequestsApiSlice.endpoints.getBookRequests.useQuery;
export const useSendBookRequestEmailMutation =
    bookRequestsApiSlice.endpoints.sendBookRequestEmail.useMutation;
