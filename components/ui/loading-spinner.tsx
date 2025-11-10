"use client";

import { motion } from 'framer-motion';
import Image from 'next/image';

interface LoadingSpinnerProps {
  text?: string;
}

const LoadingSpinner = ({ text = "Loading..." }: LoadingSpinnerProps) => (
  <div className="flex flex-col items-center justify-center gap-4 p-8">
    <motion.div
      animate={{
        scale: [1, 1.05, 1],
        opacity: [0.8, 1, 0.8],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      <Image 
        src="/derhex-logo.png" 
        alt="Loading..." 
        width={80} 
        height={80} 
        priority
        className='rounded-full'
      />
    </motion.div>
    <p className="text-gray-400 font-space-grotesk animate-pulse">{text}</p>
  </div>
);

export default LoadingSpinner;
