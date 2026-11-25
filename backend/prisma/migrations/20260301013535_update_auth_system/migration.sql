-- AlterTable: Make username optional and add email/phone as required fields
-- Add reset token fields for password recovery

-- Make username nullable
ALTER TABLE "User" ALTER COLUMN "username" DROP NOT NULL;

-- Make email required and unique
ALTER TABLE "User" ALTER COLUMN "email" SET NOT NULL;
-- User_email_key was created by 20260227075127_add_user_name.

-- Make phone required and unique
ALTER TABLE "User" ALTER COLUMN "phone" SET NOT NULL;
-- User_phone_key was created by 20260221211701_init_v2.

-- Add password reset fields
ALTER TABLE "User" ADD COLUMN "resetToken" TEXT;
ALTER TABLE "User" ADD COLUMN "resetTokenExpiry" TIMESTAMP(3);
