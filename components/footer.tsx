import { FaTwitter, FaTelegram, FaDiscord } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="bg-gray-900/80 backdrop-blur-xl border-t border-purple-500/20 text-white">
      <div className="container mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center gap-3 mb-6 md:mb-0">
            <img src="/derhex-logo.png" alt="Derhex" width={65} height={65} />
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-primary transition-colors">
              <FaTwitter size={24} />
            </a>
            <a href="#" className="hover:text-primary transition-colors">
              <FaTelegram size={24} />
            </a>
            <a href="#" className="hover:text-primary transition-colors">
              <FaDiscord size={24} />
            </a>
          </div>
        </div>
        <div className="mt-8 border-t border-gray-800 pt-6 text-center text-gray-400 text-sm">
          <p>&copy; {new Date().getFullYear()} Derhex. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
