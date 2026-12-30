import { computed, ref, watch } from 'vue'
import { call, useFileUpload } from 'frappe-ui'
import { __ } from '@helpdesk/shared/translation'
import { isContentEmpty, runAction, uploadableFileTypes } from '@helpdesk/shared/utils'

export function useReplyComposer(ticket, { ticketId, canReply, isAgent }) {
  const isComposerOpen = ref(false)
  const reply = ref('')
  const composerCc = ref<string[]>([])

  // A draft stays with its ticket: switching swaps it in before the next render.
  const drafts = new Map<string, { reply: string; open: boolean }>()
  watch(
    ticketId,
    (next, previous) => {
      if (previous) drafts.set(previous, { reply: reply.value, open: isComposerOpen.value })
      const draft = drafts.get(next)
      reply.value = draft?.reply || ''
      isComposerOpen.value = draft?.open || false
      composerCc.value = []
    },
    { flush: 'sync' },
  )

  // Opening the composer copies the latest Cc, minus the agents in To, like reply all.
  let keepCc = false
  watch(isComposerOpen, (open) => {
    if (open && !keepCc && !composerCc.value.length) composerCc.value = [...(ticket.data?.reply_cc || [])]
    keepCc = false
  })

  // From an email's Reply (no Cc) or Reply all (its Cc).
  function replyTo(cc: string[]) {
    keepCc = !isComposerOpen.value
    composerCc.value = cc
    isComposerOpen.value = true
  }
  const isSending = ref(false)
  // Composer overlays the thread; its height is kept clear below.
  const composerReserve = ref(0)

  function uploadFile(file: File) {
    return useFileUpload().upload(file, {
      private: true,
      doctype: 'HD Ticket',
      docname: ticket.data?.name,
    })
  }

  const acceptedFileTypes = computed(() => uploadableFileTypes(isAgent.value)?.join(','))

  function discard() {
    reply.value = ''
    isComposerOpen.value = false
  }

  async function send({ body, attachments, cc, bcc, reset }) {
    // An attachment alone is a reply; the composer enables Send for it.
    if (isContentEmpty(body) && !attachments?.length) return
    const sent = await runAction(
      async () => {
        await call('run_doc_method', {
          dt: 'HD Ticket',
          dn: ticket.data.name,
          method: 'create_communication_via_contact',
          args: { message: body, attachments, cc, bcc },
        })
        reset()
        discard()
      },
      { busy: isSending, fallback: __('Could not send the message') },
    )
    // Outside the action: a failed refetch must not trigger a resend.
    if (sent) ticket.fetch()
    return sent
  }

  return {
    canReply,
    isComposerOpen,
    composerCc,
    replyTo,
    composerReserve,
    reply,
    isSending,
    uploadFile,
    acceptedFileTypes,
    send,
  }
}

export function splitEmails(value?: string) {
  return (value || '').split(',').map((email) => email.trim()).filter(Boolean)
}
