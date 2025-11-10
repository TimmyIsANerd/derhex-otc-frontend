"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { motion } from "framer-motion"
import { FaArrowLeft, FaCheck } from "react-icons/fa"
import { useRouter, useParams, notFound } from "next/navigation"
import { toast } from "sonner" // Import toast
import { verifyOtp, resendOtp } from "@/services/bot";

export default function OTPVerification() {
  const router = useRouter()
  const params = useParams()
  const { id } = params

  // If no ID is present in the URL, redirect to 404
  // This check is still useful if the component is rendered directly without a dynamic segment
  if (!id) {
    notFound()
  }

  const [otp, setOtp] = useState(["", "", "", "", "", ""])
  const [isLoading, setIsLoading] = useState(false)
  const [isVerified, setIsVerified] = useState(false)
  const [timeLeft, setTimeLeft] = useState(300) // 5 minutes in seconds
  const [canResend, setCanResend] = useState(false)
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000)
      return () => clearTimeout(timer)
    } else {
      setCanResend(true)
    }
  }, [timeLeft])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const handleInputChange = (index: number, value: string) => {
    if (value.length > 1) return // Prevent multiple characters

    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData("text").slice(0, 6)
    const newOtp = [...otp]

    for (let i = 0; i < pastedData.length && i < 6; i++) {
      if (/^\d$/.test(pastedData[i])) {
        newOtp[i] = pastedData[i]
      }
    }

    setOtp(newOtp)

    // Focus the next empty input or the last one
    const nextEmptyIndex = newOtp.findIndex((digit) => digit === "")
    if (nextEmptyIndex !== -1) {
      inputRefs.current[nextEmptyIndex]?.focus()
    } else {
      inputRefs.current[5]?.focus()
    }
  }

  const handleVerify = async () => {
    const otpCode = otp.join("")
    if (otpCode.length !== 6) {
      toast.error("Please enter a 6-digit code.")
      return
    }

    setIsLoading(true)

    try {
      const response = await verifyOtp({
        tgUserId: id as string,
        otp: otpCode,
      });

      if (response) {
        setIsVerified(true);
        toast.success("Code verified successfully!");
        setTimeout(() => {
          router.push("/dashboard/otc-desk");
        }, 1500);
      }
    } catch (error: any) {
      console.log(error)
      const errorMessage = error.response?.data?.message || "An unexpected error occurred.";
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }

  const handleResend = async () => {
    setIsLoading(true);
    try {
      const response = await resendOtp({
        tgUserId: id as string,
      });

      if (response) {
        toast.info("Verification code resent!");
        setTimeLeft(300); // Reset timer to 5 minutes
        setCanResend(false);
        setOtp(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
    } catch (error: any) {
      console.log(error)
      const errorMessage = error.response?.data?.message || "An unexpected error occurred.";
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }

  const isComplete = otp.every((digit) => digit !== "")

  if (isVerified) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 flex items-center justify-center p-4">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <FaCheck className="text-4xl text-white" />
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="font-space-grotesk text-3xl font-bold text-white mb-2"
          >
            Verification Successful!
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-gray-400 font-space-grotesk"
          >
            Redirecting to your dashboard...
          </motion.p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 flex items-center justify-center p-4">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{
            duration: 10,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        />
      </div>

      {/* Main verification card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="bg-gray-900/80 backdrop-blur-xl border border-purple-500/20 rounded-2xl p-8 shadow-2xl">
          {/* Back button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => router.back()}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-6 font-space-grotesk"
          >
            <FaArrowLeft className="text-sm" />
            Back
          </motion.button>

          {/* Logo and branding */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-center mb-8"
          >
            <div className="flex justify-center mb-6">
              <motion.div whileHover={{ scale: 1.05 }} transition={{ type: "spring", stiffness: 300 }}>
                <img src="/derhex-logo.png" alt="Derhex OTC" width={80} height={80} className="mx-auto" />
              </motion.div>
            </div>
            <h1 className="font-space-grotesk text-3xl font-bold text-white mb-2">Verify Your Code</h1>
            <p className="text-gray-400 font-space-grotesk text-sm">
              We've sent a 6-digit verification code to your device
            </p>
          </motion.div>

          {/* OTP Input */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-6"
          >
            <div className="flex gap-3 justify-center mb-4">
              {otp.map((digit, index) => (
                <motion.input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleInputChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  whileFocus={{ scale: 1.05, borderColor: "#7B4EEE" }}
                  className="w-12 h-12 bg-gray-800/50 border border-gray-700 rounded-lg text-white text-center text-xl font-bold focus:border-purple-500 focus:outline-none transition-all font-space-grotesk"
                />
              ))}
            </div>

            {/* Timer */}
            <div className="text-center mb-4">
              <span className="text-gray-400 font-space-grotesk text-sm">
                Code expires in: <span className="text-white font-semibold">{formatTime(timeLeft)}</span>
              </span>
            </div>

            {/* Resend button */}
            <div className="text-center">
              {canResend ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleResend}
                  className="text-purple-400 hover:text-purple-300 transition-colors font-space-grotesk text-sm underline"
                >
                  Resend verification code
                </motion.button>
              ) : (
                <span className="text-gray-500 font-space-grotesk text-sm">
                  Resend available in {formatTime(timeLeft)}
                </span>
              )}
            </div>
          </motion.div>

          {/* Verify button */}
          <motion.button
            whileHover={
              isComplete && !isLoading
                ? {
                  scale: 1.02,
                  boxShadow: "0 0 25px rgba(123, 78, 238, 0.4)",
                }
                : {}
            }
            whileTap={isComplete && !isLoading ? { scale: 0.98 } : {}}
            onClick={handleVerify}
            disabled={!isComplete || isLoading}
            className={`w-full py-4 px-6 rounded-xl flex items-center justify-center gap-3 transition-all duration-300 shadow-lg font-space-grotesk font-semibold ${isComplete && !isLoading
              ? "bg-gradient-to-r from-[#7B4EEE] to-purple-600 hover:from-[#8B5EFE] hover:to-purple-500 text-white hover:shadow-purple-500/25"
              : "bg-gray-700/50 text-gray-400 cursor-not-allowed"
              }`}
          >
            {isLoading ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
                Verifying...
              </>
            ) : (
              "Verify Code"
            )}
          </motion.button>

          {/* Footer text */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="mt-6 text-center"
          >
            <p className="text-xs text-gray-500 font-space-grotesk">
              Didn't receive the code? Check your spam folder or try resending
            </p>
          </motion.div>
        </div>

        {/* Subtle glow effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-2xl blur-xl -z-10"></div>
      </motion.div>
    </div>
  )
}
