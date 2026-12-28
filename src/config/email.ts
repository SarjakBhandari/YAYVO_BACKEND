import nodemailer from "nodemailer";
import { EMAIL_PASS, EMAIL_USER } from "./";

export const sendEmail = async (
    to: string,
    subject: string,
    html: string
) => {
    // Create transporter only when sending an email
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: EMAIL_USER,
            pass: EMAIL_PASS,
        },
    });

    const mailOptions = {
        from: `Yayvo <${EMAIL_USER}>`,
        to,
        subject,
        html,
    };

    await transporter.sendMail(mailOptions);
};