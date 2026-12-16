import { describe, expect, it, vi } from "vitest";

import {
  renderAdvisorExport,
  renderAdvisorInvite,
} from "@/services/email/templates/advisor";
import { renderAuthEmailTemplate } from "@/services/email/templates/auth";
import {
  BILLING_NOTICE_TEMPLATES,
  renderBillingNotice,
} from "@/services/email/templates/billing";
import { renderDocumentEmailTemplate } from "@/services/email/templates/document";
import type { RenderedEmail } from "@/services/email/templates/layout";
import { renderPaymentReminder } from "@/services/email/templates/reminder";

vi.mock("@/lib/auth", () => ({ auth: {} }));

const expiresAt = new Date("2026-12-31T10:00:00Z");

function samples(): Array<[string, RenderedEmail]> {
  return [
    [
      "document",
      renderDocumentEmailTemplate({
        documentType: "invoice",
        fullNumber: "2026-0001",
        totalFormatted: "121,00 €",
        issuerLegalName: "Estudio Norte, S.L.",
        shareUrl: "https://factum.example/d/token",
        customMessage: "Gracias.",
      }),
    ],
    [
      "reminder",
      renderPaymentReminder({
        issuerName: "Estudio Norte, S.L.",
        documentNumber: "2026-0001",
        dueDate: "2026-12-01",
        pendingCents: 12_100,
        paymentLines: ["IBAN: ES91 2100 0418 4502 0005 1332"],
        publicUrl: "https://factum.example/d/token",
        today: "2026-12-15",
      }),
    ],
    ["verify", renderAuthEmailTemplate("verify_email", "https://x.test/v")],
    ["reset", renderAuthEmailTemplate("reset_password", "https://x.test/r")],
    [
      "advisor-invite",
      renderAdvisorInvite({
        companyName: "Estudio Norte, S.L.",
        acceptUrl: "https://x.test/a",
        expiresAt,
      }),
    ],
    [
      "advisor-export",
      renderAdvisorExport({
        companyName: "Estudio Norte, S.L.",
        periodLabel: "4T 2026",
        downloadUrl: "https://x.test/d",
        expiresAt,
      }),
    ],
    ...BILLING_NOTICE_TEMPLATES.map(
      (template) =>
        [
          template,
          renderBillingNotice(template, {
            planLabel: "Pro",
            graceUntil: expiresAt,
            billingUrl: "https://x.test/billing",
          }),
        ] as [string, RenderedEmail],
    ),
  ];
}

describe("FACTUM email layout (US6, FR-028)", () => {
  it.each(samples())("%s has at most one primary button", (_, email) => {
    const buttons = email.html.match(/data-role="primary-action"/g) ?? [];
    expect(buttons.length).toBeLessThanOrEqual(1);
  });

  it.each(samples())("%s ends with the brand footer", (_, email) => {
    expect(email.html).toMatch(/data-role="brand-footer"[^>]*>\s*[^<]*FACTUM/);
  });

  it.each(samples())(
    "%s uses a 600 px table layout with inline styles only",
    (_, email) => {
      expect(email.html).toContain('width="600"');
      expect(email.html).not.toMatch(/<style|<link|class="/);
    },
  );

  it.each(samples())("%s gives every image an alt text", (_, email) => {
    for (const image of email.html.match(/<img\b[^>]*>/g) ?? []) {
      expect(image).toMatch(/\balt="[^"]*"/);
    }
  });

  it("puts the issuer first in documents and reminders", () => {
    for (const [name, email] of samples().slice(0, 2)) {
      expect(email.html, name).toContain("Estudio Norte, S.L.");
      expect(email.html, name).toContain("Enviado con FACTUM");
    }
  });

  it("keeps the turquoise button text dark for contrast", () => {
    const [, email] = samples()[0] ?? [];
    expect(email?.html).toMatch(
      /background:#20B8A6[\s\S]*?color:#1B1F27[^>]*>Ver documento/,
    );
  });
});
