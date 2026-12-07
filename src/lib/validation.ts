import { NextResponse } from 'next/server';
import { z, ZodSchema } from 'zod';

const trimmedString = (label: string, min = 1, max = 200) =>
  z.string().trim().min(min, `${label} required`).max(max, `${label} too long`);

const nonNegNumber = (label: string) =>
  z.number({ message: `${label} must be a number` }).min(0, `${label} must be non-negative`);

export const STAGES = [
  'Spec Received',
  'RFQ Float',
  'Technical Negotiation',
  'Commercial Negotiation',
  'Award',
] as const;

const stage = z.enum(STAGES);
const origin = z.enum(['Domestic', 'Import']);
const currency = z.enum(['INR', 'USD', 'GBP', 'EUR', 'JPY', 'AED', 'SGD']);
const role = z.enum(['admin', 'user', 'viewer']);

export const LoginSchema = z.object({
  email: z.string().trim().email('valid email required'),
  password: z.string().min(8, 'password must be at least 8 characters'),
  transfer: z.boolean().optional().default(false),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'current password required'),
  newPassword: z.string().min(8, 'new password must be at least 8 characters'),
});

export const ProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(1, 'name required').max(200, 'name too long'),
  jobTitle: z.string().trim().max(200, 'job title too long').optional().default(''),
});

export const SignupSchema = z.object({
  email:        z.string().trim().email('valid email required'),
  password:     z.string().min(8, 'password must be at least 8 characters'),
  fullName:     trimmedString('fullName', 1, 200),
  jobTitle:     z.string().trim().max(200).optional().default(''),
  orgName:      z.string().trim().max(200).optional().default('My Organisation'),
  orgType:      z.string().trim().max(100).optional().default(''),
  website:      z.string().trim().max(300).optional().default(''),
  addressLine1: z.string().trim().max(300).optional().default(''),
  city:         z.string().trim().max(100).optional().default(''),
  stateRegion:  z.string().trim().max(100).optional().default(''),
  country:      z.string().trim().max(100).optional().default(''),
  phone:        z.string().trim().max(50).optional().default(''),
  couponCode:   z.string().trim().max(50).optional().default(''),
  seedData:     z.boolean().optional().default(false),
});

// Create-time detail fields default to '' so new rows always have concrete values.
const projectDetailFields = {
  address:                  z.string().trim().max(500).optional().default(''),
  projectType:              z.string().trim().max(100).optional().default(''),
  builtUpArea:              z.string().trim().max(200).optional().default(''),
  estimatedStartDate:       z.string().nullable().optional(),
  estimatedDurationMonths:  z.number().int().min(0).nullable().optional(),
  tenderedCost:             nonNegNumber('tenderedCost').nullable().optional(),
  projectManager:           z.string().trim().max(200).optional().default(''),
  clientContactName:        z.string().trim().max(200).optional().default(''),
  clientContactEmail:       z.string().trim().max(300).optional().default(''),
  clientContactPhone:       z.string().trim().max(50).optional().default(''),
  projectRemarks:           z.string().trim().max(2000).optional().default(''),
};

// Update-time detail fields have NO defaults — so a partial update (e.g. just
// changing status) stays partial and never wipes existing metadata to ''.
const projectDetailFieldsOptional = {
  address:                  z.string().trim().max(500).optional(),
  projectType:              z.string().trim().max(100).optional(),
  builtUpArea:              z.string().trim().max(200).optional(),
  estimatedStartDate:       z.string().nullable().optional(),
  estimatedDurationMonths:  z.number().int().min(0).nullable().optional(),
  tenderedCost:             nonNegNumber('tenderedCost').nullable().optional(),
  projectManager:           z.string().trim().max(200).optional(),
  clientContactName:        z.string().trim().max(200).optional(),
  clientContactEmail:       z.string().trim().max(300).optional(),
  clientContactPhone:       z.string().trim().max(50).optional(),
  projectRemarks:           z.string().trim().max(2000).optional(),
};

export const ProjectCreateSchema = z.object({
  name:   trimmedString('name'),
  client: z.string().trim().max(200).optional().default(''),
  budget: nonNegNumber('budget').optional().default(0),
  ...projectDetailFields,
});

export const ProjectUpdateSchema = z
  .object({
    name:   trimmedString('name').optional(),
    client: z.string().trim().max(200).optional(),
    budget: nonNegNumber('budget').optional(),
    status: z.enum(['Active', 'Paused', 'On Hold', 'Completed']).optional(),
    ...projectDetailFieldsOptional,
  })
  .refine(o => Object.keys(o).length > 0, { message: 'No valid fields' });

export const PackageCreateSchema = z.object({
  projectId: trimmedString('projectId'),
  name: trimmedString('name'),
  category: z.string().trim().max(100).optional().default(''),
  origin: origin.optional().default('Domestic'),
  currency: currency.optional().default('INR'),
});

export const PackageUpdateSchema = z
  .object({
    currentStage: stage.optional(),
    awardValue: nonNegNumber('awardValue').optional(),
    awardedVendorId: z.string().nullable().optional(),
  })
  .refine(o => Object.keys(o).length > 0, { message: 'No valid fields' });

export const AwardSchema = z.object({
  awardValue: nonNegNumber('awardValue'),
  awardedVendor: trimmedString('awardedVendor'),
});

export const VendorCreateSchema = z.object({
  name: trimmedString('name'),
  quoted: nonNegNumber('quoted'),
  revised: nonNegNumber('revised'),
});

export const VendorUpdateSchema = z
  .object({
    name: trimmedString('name').optional(),
    quotedAmount: nonNegNumber('quotedAmount').optional(),
    revisedAmount: nonNegNumber('revisedAmount').optional(),
  })
  .refine(o => Object.keys(o).length > 0, { message: 'No valid fields' });

export const RemarkCreateSchema = z.object({
  text: trimmedString('text', 1, 2000),
  imageUrls:  z.array(z.string().max(1000)).max(10).optional(),
  imageBytes: z.number().int().min(0).optional(),
});

export const DocumentCreateSchema = z.object({
  name: trimmedString('name'),
  size: z.string().max(50).optional().default(''),
  sizeBytes: z.number().int().min(0).optional().default(0),
  type: z.string().max(200).optional().default(''),
  storagePath: z.string().max(1000).optional().default(''),
});

export const InvoiceCreateSchema = z.object({
  amount: nonNegNumber('amount').refine(v => v > 0, 'amount must be greater than 0'),
  invoiceNumber: trimmedString('invoiceNumber', 1, 100),
  invoiceDate: z.string().min(1, 'invoiceDate required'),
  notes: trimmedString('notes', 1, 1000),
});

export const CashInflowCreateSchema = z.object({
  onAccount:    trimmedString('onAccount', 1, 500),
  fromParty:    trimmedString('fromParty', 1, 200),
  dateReceived: z.string().min(1, 'dateReceived required'),
  amount:       nonNegNumber('amount').refine(v => v > 0, 'amount must be greater than 0'),
  remarks:      trimmedString('remarks', 1, 1000),
});

export const CashOutflowCreateSchema = z.object({
  toWhom:       trimmedString('toWhom', 1, 200),
  onAccountOf:  trimmedString('onAccountOf', 1, 500),
  datePaid:     z.string().min(1, 'datePaid required'),
  amount:       nonNegNumber('amount').refine(v => v > 0, 'amount must be greater than 0'),
  remarks:      trimmedString('remarks', 1, 1000),
});

export const CategoryCreateSchema = z.object({
  name: trimmedString('name', 1, 100),
});

export const CategoryUpdateSchema = z.object({
  name: trimmedString('name', 1, 100),
});

export const CompanyUpdateSchema = z.object({
  name: trimmedString('name').optional().default('Procurement Dashboard'),
  tagline: z.string().max(200).optional().default(''),
  logoUrl: z.string().max(500).optional().nullable(),
  contactEmail: z.string().email().optional().nullable().or(z.literal('')),
  primaryColor: z.string().max(20).optional().nullable(),
  defaultCurrency: z.enum(['INR', 'USD', 'GBP', 'EUR', 'JPY', 'AED', 'SGD']).optional().default('INR'),
});

// Organisation registration details — editable by the org admin and platform admin.
// Every field is optional free text; empty strings are normalised to null on write.
const regText = (max: number) => z.string().trim().max(max).optional().nullable();

export const OrgRegistrationUpdateSchema = z.object({
  contact_name:  regText(120),
  contact_title: regText(120),
  contact_email: z.string().trim().max(200).email().optional().nullable().or(z.literal('')),
  phone:         regText(40),
  org_type:      regText(80),
  website:       regText(200),
  address_line1: regText(300),
  city:          regText(120),
  state_region:  regText(120),
  country:       regText(120),
});

export const UserCreateSchema = z.object({
  username: trimmedString('username', 3, 50),
  password: z.string().min(8, 'password must be at least 8 chars'),
  fullName: trimmedString('fullName').optional(),
  role: role.optional().default('user'),
  canEdit: z.boolean().optional().default(false),
});

export const UserUpdateSchema = z
  .object({
    fullName: trimmedString('fullName').optional(),
    role: role.optional(),
    canEdit: z.boolean().optional(),
    password: z.string().min(8, 'password must be at least 8 chars').optional(),
  })
  .refine(o => Object.keys(o).length > 0, { message: 'No valid fields' });

export type Parsed<T extends ZodSchema> = z.infer<T>;

export async function parseBody<T extends ZodSchema>(
  req: Request,
  schema: T
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, response: NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }) };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    const message = issue ? `${issue.path.join('.') || 'body'}: ${issue.message}` : 'Invalid request';
    return { ok: false, response: NextResponse.json({ error: message }, { status: 400 }) };
  }
  return { ok: true, data: result.data };
}
