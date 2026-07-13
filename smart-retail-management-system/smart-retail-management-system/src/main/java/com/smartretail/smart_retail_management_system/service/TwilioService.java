package com.smartretail.smart_retail_management_system.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import com.smartretail.smart_retail_management_system.model.Sale;
import com.smartretail.smart_retail_management_system.model.SaleItem;
import com.smartretail.smart_retail_management_system.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import jakarta.annotation.PostConstruct;

import com.twilio.Twilio;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import com.sendgrid.*;
import com.sendgrid.helpers.mail.Mail;
import com.sendgrid.helpers.mail.objects.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;

import java.io.File;
import java.io.FileOutputStream;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class TwilioService {

    private static final Logger logger = LoggerFactory.getLogger(TwilioService.class);

    @Value("${twilio.account.sid}")
    private String accountSid;

    @Value("${twilio.auth.token}")
    private String authToken;

    @Value("${twilio.phone.number}")
    private String twilioPhoneNumber;

    @Value("${twilio.email.sender}")
    private String emailSender;

    @Value("${receipts.upload.dir}")
    private String receiptsDir;

    @Autowired
    private ProductRepository productRepository;

    @PostConstruct
    public void init() {
        if (accountSid != null && !accountSid.isEmpty() && !accountSid.startsWith("ACmocked")) {
            try {
                Twilio.init(accountSid, authToken);
                logger.info("Initialized Twilio API with Account SID: {}", accountSid);
            } catch (Exception e) {
                logger.error("Failed to initialize Twilio API: {}", e.getMessage());
            }
        } else {
            logger.warn("Twilio credentials not configured or using placeholders. Twilio SMS will run in mock mode.");
        }
    }

    public void sendOtp(String phone, String otp) {
        if (accountSid != null && !accountSid.isEmpty() && !accountSid.startsWith("ACmocked")) {
            try {
                Message message = Message.creator(
                        new PhoneNumber(phone),
                        new PhoneNumber(twilioPhoneNumber),
                        "Your SmartRetail verification OTP code is: " + otp
                ).create();
                logger.info("Sent real Twilio SMS OTP, Message SID: {}", message.getSid());
            } catch (Exception e) {
                logger.error("Failed to send Twilio SMS OTP to {}: {}", phone, e.getMessage());
            }
        } else {
            logger.info("[Twilio SMS Sandbox] Sending OTP code [{}] to phone number: {}", otp, phone);
        }
    }

    public void sendReceiptAlert(String phone, Integer saleId, BigDecimal totalAmount) {
        if (accountSid != null && !accountSid.isEmpty() && !accountSid.startsWith("ACmocked")) {
            try {
                Message message = Message.creator(
                        new PhoneNumber(phone),
                        new PhoneNumber(twilioPhoneNumber),
                        "Thank you for shopping! SmartRetail Sale #" + saleId + " confirmed. Total Amount: INR " + totalAmount
                ).create();
                logger.info("Sent real Twilio SMS receipt alert, Message SID: {}", message.getSid());
            } catch (Exception e) {
                logger.error("Failed to send Twilio SMS receipt alert to {}: {}", phone, e.getMessage());
            }
        } else {
            logger.info("[Twilio SMS Sandbox] Sending receipt alert for Sale #{} (Amount: INR {}) to phone: {}", 
                    saleId, totalAmount, phone);
        }
    }

    public String generateReceiptPdf(Sale sale, List<SaleItem> items, String customerName, String branchName) {
        try {
            // Ensure folder exists
            File dir = new File(receiptsDir);
            if (!dir.exists()) {
                dir.mkdirs();
            }

            String filename = "receipt_" + sale.getSaleId() + ".pdf";
            String destPath = receiptsDir + filename;
            File file = new File(destPath);
            
            Document document = new Document(PageSize.A6, 15, 15, 20, 20); // standard receipt dimensions (A6)
            PdfWriter.getInstance(document, new FileOutputStream(file));
            document.open();

            // Font styles
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, Font.BOLD);
            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, Font.BOLD);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 7, Font.NORMAL);
            Font footerFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 6, Font.ITALIC);

            // Title
            Paragraph title = new Paragraph("SMART RETAIL PLATFORM", titleFont);
            title.setAlignment(Element.ALIGN_CENTER);
            document.add(title);

            // Branch info
            Paragraph branchInfo = new Paragraph(branchName, FontFactory.getFont(FontFactory.HELVETICA, 8));
            branchInfo.setAlignment(Element.ALIGN_CENTER);
            document.add(branchInfo);
            
            document.add(new Paragraph("--------------------------------------------------", bodyFont));

            // Metadata
            document.add(new Paragraph("Receipt ID: TXN-" + sale.getSaleId(), bodyFont));
            document.add(new Paragraph("Date: " + (sale.getSaleTimestamp() != null ? 
                    sale.getSaleTimestamp().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")) : "Now"), bodyFont));
            document.add(new Paragraph("Cashier ID: #" + sale.getCashierId(), bodyFont));
            document.add(new Paragraph("Customer: " + (customerName != null ? customerName : "Walk-in Guest"), bodyFont));
            document.add(new Paragraph("Payment Method: " + sale.getPaymentMethod(), bodyFont));

            document.add(new Paragraph("--------------------------------------------------", bodyFont));

            // Table of items
            PdfPTable table = new PdfPTable(4); // 4 columns
            table.setWidthPercentage(100);
            table.setWidths(new float[]{40f, 20f, 15f, 25f}); // column ratios

            table.addCell(new PdfPCell(new Phrase("Item", headerFont)));
            table.addCell(new PdfPCell(new Phrase("Price", headerFont)));
            table.addCell(new PdfPCell(new Phrase("Qty", headerFont)));
            table.addCell(new PdfPCell(new Phrase("Total", headerFont)));

            for (SaleItem item : items) {
                String prodName = productRepository.findById(item.getProductId())
                        .map(p -> p.getName())
                        .orElse("Product #" + item.getProductId());
                
                table.addCell(new PdfPCell(new Phrase(prodName, bodyFont)));
                table.addCell(new PdfPCell(new Phrase(item.getUnitPriceAtSale().toString(), bodyFont)));
                table.addCell(new PdfPCell(new Phrase(item.getQuantity().toString(), bodyFont)));
                table.addCell(new PdfPCell(new Phrase(item.getLineTotal().toString(), bodyFont)));
            }

            document.add(table);

            document.add(new Paragraph("--------------------------------------------------", bodyFont));

            // Pricing Summary
            PdfPTable summaryTable = new PdfPTable(2);
            summaryTable.setWidthPercentage(100);
            summaryTable.setWidths(new float[]{65f, 35f});

            summaryTable.addCell(new PdfPCell(new Phrase("Subtotal:", bodyFont)));
            summaryTable.addCell(new PdfPCell(new Phrase("INR " + sale.getSubtotal(), bodyFont)));

            summaryTable.addCell(new PdfPCell(new Phrase("GST (18%):", bodyFont)));
            summaryTable.addCell(new PdfPCell(new Phrase("INR " + sale.getGstAmount(), bodyFont)));

            summaryTable.addCell(new PdfPCell(new Phrase("Discount Applied:", bodyFont)));
            summaryTable.addCell(new PdfPCell(new Phrase("INR -" + sale.getDiscountApplied(), bodyFont)));

            summaryTable.addCell(new PdfPCell(new Phrase("Total Amount:", headerFont)));
            summaryTable.addCell(new PdfPCell(new Phrase("INR " + sale.getTotalAmount(), headerFont)));

            document.add(summaryTable);

            document.add(new Paragraph("--------------------------------------------------", bodyFont));

            // Footer
            Paragraph footer = new Paragraph("Thank you for shopping with us!\nThis is a digital receipt.", footerFont);
            footer.setAlignment(Element.ALIGN_CENTER);
            document.add(footer);

            document.close();

            logger.info("Generated PDF invoice successfully at: {}", file.getAbsolutePath());
            return destPath;

        } catch (Exception e) {
            logger.error("Error generating receipt PDF: {}", e.getMessage());
            return null;
        }
    }

    public void sendEmailReceipt(String email, String pdfPath) {
        if (authToken != null && !authToken.isEmpty() && !authToken.startsWith("mocked")) {
            try {
                Email from = new Email(emailSender != null ? emailSender : "receipts@smartretail.com");
                String subject = "SmartRetail Digital Receipt - Sale Invoice";
                Email to = new Email(email);
                Content content = new Content("text/plain", "Dear Customer,\n\nPlease find attached your digital receipt PDF for your recent purchase at SmartRetail.\n\nThank you for shopping with us!");
                Mail mail = new Mail(from, subject, to, content);

                Path path = Paths.get(pdfPath);
                if (Files.exists(path)) {
                    byte[] fileData = Files.readAllBytes(path);
                    String fileAsString = Base64.getEncoder().encodeToString(fileData);
                    Attachments attachments = new Attachments();
                    attachments.setContent(fileAsString);
                    attachments.setType("application/pdf");
                    attachments.setFilename(path.getFileName().toString());
                    attachments.setDisposition("attachment");
                    mail.addAttachments(attachments);
                }

                SendGrid sg = new SendGrid(authToken);
                Request request = new Request();
                request.setMethod(Method.POST);
                request.setEndpoint("mail/send");
                request.setBody(mail.build());
                Response response = sg.api(request);
                logger.info("Sent email receipt via SendGrid, Status Code: {}", response.getStatusCode());
            } catch (Exception e) {
                logger.error("Failed to send email receipt via SendGrid: {}", e.getMessage());
            }
        } else {
            logger.info("[Twilio SendGrid Sandbox] Sending invoice attachment ({}) to customer email: {}", pdfPath, email);
        }
    }

    public boolean sendPasswordSms(String phone, String password) {
        if (accountSid != null && !accountSid.isEmpty() && !accountSid.startsWith("ACmocked")) {
            try {
                Message message = Message.creator(
                        new PhoneNumber(phone),
                        new PhoneNumber(twilioPhoneNumber),
                        "Your new SmartRetail password is: " + password
                ).create();
                // We do NOT log the password here
                return true;
            } catch (Exception e) {
                // Return false to fallback to email
                return false;
            }
        } else {
            // Mock mode success
            return true;
        }
    }

    public boolean sendPasswordEmail(String emailAddress, String password) {
        if (authToken != null && !authToken.isEmpty() && !authToken.startsWith("mocked")) {
            try {
                Email from = new Email(emailSender != null ? emailSender : "noreply@smartretail.com");
                String subject = "SmartRetail - Your Account Password";
                Email to = new Email(emailAddress);
                Content content = new Content("text/plain", "Dear User,\n\nYour new SmartRetail account password has been generated.\n\nPassword: " + password + "\n\nPlease login and change it immediately.");
                Mail mail = new Mail(from, subject, to, content);

                SendGrid sg = new SendGrid(authToken);
                Request request = new Request();
                request.setMethod(Method.POST);
                request.setEndpoint("mail/send");
                request.setBody(mail.build());
                Response response = sg.api(request);
                return response.getStatusCode() >= 200 && response.getStatusCode() < 300;
            } catch (Exception e) {
                return false;
            }
        } else {
            // Mock mode success
            return true;
        }
    }
}
