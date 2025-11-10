"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { FaEdit, FaUser, FaEnvelope, FaBuilding, FaGlobe, FaLink, FaCamera, FaTelegram } from "react-icons/fa"
import { toast } from "sonner"
import { getProfile, updateProfile } from "@/services/user"

export default function ProfileSettings() {
  const [editingField, setEditingField] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    legalName: "",
    displayName: "",
    bio: "",
    businessName: "",
    website: "",
    socialLinks: "",
    profilePhoto: "",
  })
  const [saving, setSaving] = useState(false)

  const handleEdit = (field: string) => {
    setEditingField(field)
  }

  const handleSave = async (field: string) => {
    try {
      setSaving(true)
      const payload: any = { [field]: (formData as any)[field] }
      const res = await updateProfile(payload)
      const sp = res?.user?.socialProfile || {}
      setFormData(prev => ({
        ...prev,
        displayName: sp.displayName ?? prev.displayName,
        bio: sp.bio ?? prev.bio,
        businessName: sp.businessName ?? prev.businessName,
        website: sp.website ?? prev.website,
        socialLinks: sp.socialLinks ?? prev.socialLinks,
        profilePhoto: sp.profilePhoto ?? prev.profilePhoto,
      }))
      toast.success("Profile updated")
      setEditingField(null)
    } catch (e: any) {
      const msg = e?.response?.data?.message || "Failed to update profile"
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditingField(null)
  }

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getProfile()
        const sp = res?.user?.socialProfile || {}
        setFormData(prev => ({
          ...prev,
          displayName: sp.displayName || "",
          bio: sp.bio || "",
          businessName: sp.businessName || "",
          website: sp.website || "",
          socialLinks: sp.socialLinks || "",
          profilePhoto: sp.profilePhoto || "",
        }))
      } catch (e) {
        // ignore
      }
    }
    load()
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/10 to-gray-900">
      <div className="container mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="font-space-grotesk text-4xl font-bold text-white mb-2">Profile Settings</h1>
          <p className="text-gray-400 font-space-grotesk">Manage your account settings and preferences</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Account Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6"
          >
            <h2 className="font-space-grotesk font-semibold text-white text-xl mb-6">Account Information</h2>

            <div className="space-y-6">
              {/* Legal Name */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <FaUser className="text-gray-400" />
                  <div>
                    <div className="text-white font-space-grotesk">Legal name</div>
                    <div className="text-gray-400 text-sm">Available after KYC</div>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm"
                  disabled
                >
                  Edit
                </motion.button>
              </div>

              {/* Residency */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <FaBuilding className="text-gray-400" />
                  <div>
                    <div className="text-white font-space-grotesk">Residency</div>
                    <div className="text-gray-400 text-sm">Available after KYC</div>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm"
                  disabled
                >
                  Edit
                </motion.button>
              </div>

              {/* Linked Email */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <FaEnvelope className="text-gray-400" />
                  <div>
                    <div className="text-white font-space-grotesk">Linked email</div>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Edit
                </motion.button>
              </div>

              {/* Telegram */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <FaTelegram className="text-gray-400" />
                  <div>
                    <div className="text-white font-space-grotesk">Telegram</div>
                    <div className="text-gray-400 text-sm">Not connected</div>
                    <div className="text-gray-400 text-xs mt-1">
                      Access group-exclusive chats and connect the TG bot for faster deal notifications.
                    </div>
                  </div>
                </div>
                <motion.button
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0 0 15px rgba(123, 78, 238, 0.3)",
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded font-space-grotesk text-sm hover:from-[#8B5EFE] hover:to-purple-500 transition-all"
                >
                  Connect
                </motion.button>
              </div>

              {/* Account Roles */}
              <div className="p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-3 mb-4">
                  <FaUser className="text-gray-400" />
                  <div>
                    <div className="text-white font-space-grotesk">Account Roles</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="px-2 py-1 bg-gray-700 text-white rounded text-xs">User</span>
                    </div>
                    <div className="text-gray-400 text-xs mt-2">
                      Your current roles and permissions within the platform. Apply for advanced roles or opportunities
                      below.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                  >
                    Apply for Role
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                  >
                    Apply for Raise
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                  >
                    Apply as Project
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                  >
                    Apply as VC
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                  >
                    Apply as Partner
                  </motion.button>
                </div>
              </div>

              {/* Investor Suitability */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <FaUser className="text-gray-400" />
                  <div>
                    <div className="text-white font-space-grotesk">Investor Suitability</div>
                    <div className="text-red-400 text-sm">⚠ Not Completed</div>
                    <div className="text-gray-400 text-xs mt-1">
                      Complete this form to determine investment eligibility for specific deals.
                    </div>
                  </div>
                </div>
                <motion.button
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0 0 15px rgba(123, 78, 238, 0.3)",
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded font-space-grotesk text-sm hover:from-[#8B5EFE] hover:to-purple-500 transition-all"
                >
                  Complete Form
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* Investor Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6"
          >
            <h2 className="font-space-grotesk font-semibold text-white text-xl mb-6">Investor Information</h2>

            <div className="space-y-6">
              {/* KYC Status */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div>
                  <div className="text-white font-space-grotesk">KYC Status</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-yellow-400">⚠</span>
                    <span className="text-yellow-400 text-sm">Pending</span>
                  </div>
                  <div className="text-gray-400 text-xs mt-1">
                    Your KYC is being processed. This may take up to 24 hours.
                  </div>
                </div>
                <motion.button
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0 0 15px rgba(123, 78, 238, 0.3)",
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded font-space-grotesk text-sm hover:from-[#8B5EFE] hover:to-purple-500 transition-all"
                >
                  Complete KYC
                </motion.button>
              </div>

              {/* Document Information */}
              <div className="p-4 bg-gray-800/30 rounded-lg">
                <div className="text-white font-space-grotesk mb-2">Document Information</div>
                <div className="text-gray-400 text-sm">Available after KYC</div>
              </div>

              {/* User Tier */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div>
                  <div className="text-white font-space-grotesk">User Tier</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-gray-400">⭐</span>
                    <span className="text-gray-400 text-sm">No Tier</span>
                  </div>
                  <div className="text-gray-400 text-xs mt-1">
                    Your current tier level based on activity and staking. Learn how to upgrade your tier.
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Tier Info
                </motion.button>
              </div>

              {/* Investment Profile */}
              <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
                <div>
                  <div className="text-white font-space-grotesk">Investment Profile</div>
                  <div className="text-gray-400 text-sm mt-1">
                    <div>Experience:</div>
                    <div>Risk Tolerance:</div>
                    <div>Horizon:</div>
                  </div>
                </div>
                <motion.button
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0 0 15px rgba(123, 78, 238, 0.3)",
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded font-space-grotesk text-sm hover:from-[#8B5EFE] hover:to-purple-500 transition-all"
                >
                  Update
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Social Profile Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-900/50 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6 mt-8"
        >
          <h2 className="font-space-grotesk font-semibold text-white text-xl mb-6">Social Profile</h2>

          <div className="space-y-6">
            {/* Profile Photo */}
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <FaCamera className="text-gray-400" />
                <div>
                  <div className="text-white font-space-grotesk">Profile Photo</div>
                  <div className="text-gray-400 text-sm">{formData.profilePhoto ? formData.profilePhoto : "No profile photo"}</div>
                </div>
              </div>
              {editingField === "profilePhoto" ? (
                <div className="flex items-center gap-2 w-full md:w-auto md:max-w-sm">
                  <input
                    type="text"
                    value={formData.profilePhoto}
                    onChange={(e) => setFormData(prev => ({ ...prev, profilePhoto: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-gray-800/60 border border-gray-700 rounded-md text-white focus:border-purple-500 focus:outline-none"
                    placeholder="https://..."
                  />
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    disabled={saving}
                    onClick={() => handleSave("profilePhoto")}
                    className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-sm disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save"}
                  </motion.button>
                  <button
                    onClick={handleCancel}
                    className="px-3 py-2 bg-gray-700 text-gray-200 rounded-md text-sm"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => handleEdit("profilePhoto")}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Edit
                </motion.button>
              )}
            </div>

            {/* Display Name */}
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <FaUser className="text-gray-400" />
                <div>
                  <div className="text-white font-space-grotesk">Display Name</div>
                  <div className="text-gray-400 text-sm">{formData.displayName || "Not set"}</div>
                </div>
              </div>
              {editingField === "displayName" ? (
                <div className="flex items-center gap-2 w-full md:w-auto md:max-w-sm">
                  <input
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-gray-800/60 border border-gray-700 rounded-md text-white focus:border-purple-500 focus:outline-none"
                    placeholder="Your name"
                  />
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    disabled={saving}
                    onClick={() => handleSave("displayName")}
                    className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-sm disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save"}
                  </motion.button>
                  <button onClick={handleCancel} className="px-3 py-2 bg-gray-700 text-gray-200 rounded-md text-sm">Cancel</button>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => handleEdit("displayName")}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Edit
                </motion.button>
              )}
            </div>

            {/* Bio */}
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <FaEdit className="text-gray-400" />
                <div>
                  <div className="text-white font-space-grotesk">Bio</div>
                  <div className="text-gray-400 text-sm">{formData.bio || "Tell others about yourself"}</div>
                </div>
              </div>
              {editingField === "bio" ? (
                <div className="flex items-center gap-2 w-full md:w-auto md:max-w-xl">
                  <textarea
                    rows={3}
                    value={formData.bio}
                    onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-gray-800/60 border border-gray-700 rounded-md text-white focus:border-purple-500 focus:outline-none resize-none"
                    placeholder="Tell others about yourself"
                  />
                  <motion.button whileHover={{ scale: 1.02 }} disabled={saving} onClick={() => handleSave("bio")} className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-sm disabled:opacity-60">{saving ? "Saving..." : "Save"}</motion.button>
                  <button onClick={handleCancel} className="px-3 py-2 bg-gray-700 text-gray-200 rounded-md text-sm">Cancel</button>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => handleEdit("bio")}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Edit
                </motion.button>
              )}
            </div>

            {/* Business Name */}
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <FaBuilding className="text-gray-400" />
                <div>
                  <div className="text-white font-space-grotesk">Business Name</div>
                  <div className="text-gray-400 text-sm">{formData.businessName || "Not set"}</div>
                </div>
              </div>
              {editingField === "businessName" ? (
                <div className="flex items-center gap-2 w-full md:w-auto md:max-w-sm">
                  <input
                    type="text"
                    value={formData.businessName}
                    onChange={(e) => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-gray-800/60 border border-gray-700 rounded-md text-white focus:border-purple-500 focus:outline-none"
                    placeholder="Your business"
                  />
                  <motion.button whileHover={{ scale: 1.02 }} disabled={saving} onClick={() => handleSave("businessName")} className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-sm disabled:opacity-60">{saving ? "Saving..." : "Save"}</motion.button>
                  <button onClick={handleCancel} className="px-3 py-2 bg-gray-700 text-gray-200 rounded-md text-sm">Cancel</button>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => handleEdit("businessName")}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Edit
                </motion.button>
              )}
            </div>

            {/* Website */}
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <FaGlobe className="text-gray-400" />
                <div>
                  <div className="text-white font-space-grotesk">Website</div>
                  <div className="text-gray-400 text-sm">{formData.website || "No website"}</div>
                </div>
              </div>
              {editingField === "website" ? (
                <div className="flex items-center gap-2 w-full md:w-auto md:max-w-sm">
                  <input
                    type="text"
                    value={formData.website}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-gray-800/60 border border-gray-700 rounded-md text-white focus:border-purple-500 focus:outline-none"
                    placeholder="https://example.com"
                  />
                  <motion.button whileHover={{ scale: 1.02 }} disabled={saving} onClick={() => handleSave("website")} className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-sm disabled:opacity-60">{saving ? "Saving..." : "Save"}</motion.button>
                  <button onClick={handleCancel} className="px-3 py-2 bg-gray-700 text-gray-200 rounded-md text-sm">Cancel</button>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => handleEdit("website")}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Edit
                </motion.button>
              )}
            </div>

            {/* Social Links */}
            <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <FaLink className="text-gray-400" />
                <div>
                  <div className="text-white font-space-grotesk">Social Links</div>
                  <div className="text-gray-400 text-sm">{formData.socialLinks || "No social links"}</div>
                </div>
              </div>
              {editingField === "socialLinks" ? (
                <div className="flex items-center gap-2 w-full md:w-auto md:max-w-xl">
                  <textarea
                    rows={2}
                    value={formData.socialLinks}
                    onChange={(e) => setFormData(prev => ({ ...prev, socialLinks: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-gray-800/60 border border-gray-700 rounded-md text-white focus:border-purple-500 focus:outline-none resize-none"
                    placeholder="e.g. https://x.com/handle, https://t.me/handle"
                  />
                  <motion.button whileHover={{ scale: 1.02 }} disabled={saving} onClick={() => handleSave("socialLinks")} className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-md text-sm disabled:opacity-60">{saving ? "Saving..." : "Save"}</motion.button>
                  <button onClick={handleCancel} className="px-3 py-2 bg-gray-700 text-gray-200 rounded-md text-sm">Cancel</button>
                </div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => handleEdit("socialLinks")}
                  className="px-3 py-1 bg-gray-700 text-white rounded font-space-grotesk text-sm hover:bg-gray-600 transition-colors"
                >
                  Edit
                </motion.button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-gray-800">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <img src="/derhex-logo.png" alt="Derhex" width={32} height={32} />
                <span className="font-space-grotesk text-xl font-bold text-white">DERHEX</span>
              </div>
              <p className="text-gray-400 font-space-grotesk mb-6 max-w-md">
                Empowering RWAs, SAFTs, and equity through our AI-powered platform to support Top Tier projects, hidden
                gems, and forward-thinking investors with advanced tokenization and seamless investment infrastructure.
              </p>
              <div className="flex gap-4">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none transition-colors font-space-grotesk"
                />
                <motion.button
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0 0 15px rgba(123, 78, 238, 0.3)",
                  }}
                  className="px-6 py-2 bg-gradient-to-r from-[#7B4EEE] to-purple-600 text-white rounded-lg font-space-grotesk font-semibold hover:from-[#8B5EFE] hover:to-purple-500 transition-all"
                >
                  Subscribe
                </motion.button>
              </div>
            </div>

            <div>
              <h3 className="font-space-grotesk font-semibold text-white mb-4">Product</h3>
              <div className="space-y-2">
                <a href="#" className="block text-gray-400 hover:text-white transition-colors font-space-grotesk">
                  Investment Deals
                </a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors font-space-grotesk">
                  Portfolio
                </a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors font-space-grotesk">
                  Documents
                </a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors font-space-grotesk">
                  Trade
                </a>
              </div>
            </div>

            <div>
              <h3 className="font-space-grotesk font-semibold text-white mb-4">Links</h3>
              <div className="space-y-2">
                <a href="#" className="block text-gray-400 hover:text-white transition-colors font-space-grotesk">
                  Privacy Policy
                </a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors font-space-grotesk">
                  Terms of Service
                </a>
                <a href="#" className="block text-gray-400 hover:text-white transition-colors font-space-grotesk">
                  Main Website
                </a>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center mt-8 pt-8 border-t border-gray-800">
            <div className="text-gray-400 text-sm font-space-grotesk">
              © Derhex - Pioneering the Future of Investment
            </div>
            <div className="flex items-center gap-4">
              <span className="text-gray-400 text-sm font-space-grotesk">Need Support?</span>
              <a href="#" className="text-purple-400 hover:text-purple-300 transition-colors font-space-grotesk">
                LinkedIn
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
