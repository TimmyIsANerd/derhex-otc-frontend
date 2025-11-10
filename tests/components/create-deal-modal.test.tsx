import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jest } from '@jest/globals'
import CreateDealModal from '@/components/create-deal-modal'
import * as adminService from '@/services/admin'

// Mock the admin service
jest.mock('@/services/admin', () => ({
  adminCreateDeal: jest.fn()
}))

// Mock sonner toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn()
  }
}))

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn()
  })
}))

const mockAdminCreateDeal = adminService.adminCreateDeal as jest.MockedFunction<typeof adminService.adminCreateDeal>

describe('CreateDealModal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
    orderId: 'test-order-123',
    onSuccess: jest.fn()
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders correctly when open', () => {
    render(<CreateDealModal {...defaultProps} />)
    
    expect(screen.getByText('Create Deal Contract')).toBeInTheDocument()
    expect(screen.getByLabelText(/Order ID/)).toHaveValue('test-order-123')
  })

  it('does not render when closed', () => {
    render(<CreateDealModal {...defaultProps} isOpen={false} />)
    
    expect(screen.queryByText('Create Deal Contract')).not.toBeInTheDocument()
  })

  it('validates required fields', async () => {
    const user = userEvent.setup()
    render(<CreateDealModal {...defaultProps} orderId="" />)
    
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    
    // Try to submit without filling required fields
    await user.click(submitButton)
    
    // Should show validation errors
    await waitFor(() => {
      expect(screen.getByText(/Order ID is required/)).toBeInTheDocument()
    })
  })

  it('validates address formats', async () => {
    const user = userEvent.setup()
    render(<CreateDealModal {...defaultProps} />)
    
    const sellerInput = screen.getByLabelText(/Seller Address/)
    
    // Enter invalid address
    await user.clear(sellerInput)
    await user.type(sellerInput, 'invalid-address')
    
    await waitFor(() => {
      expect(screen.getByText(/Invalid seller address format/)).toBeInTheDocument()
    })
  })

  it('validates numeric amounts', async () => {
    const user = userEvent.setup()
    render(<CreateDealModal {...defaultProps} />)
    
    const sellAmountInput = screen.getByLabelText(/Sell Amount/)
    
    // Enter invalid amount
    await user.clear(sellAmountInput)
    await user.type(sellAmountInput, 'not-a-number')
    
    await waitFor(() => {
      expect(screen.getByText(/Sell amount must be a valid number/)).toBeInTheDocument()
    })
  })

  it('submits valid deal data', async () => {
    const user = userEvent.setup()
    
    const mockResponse = {
      success: true,
      message: 'Deal created successfully',
      data: {
        dealAddress: '0x1234567890123456789012345678901234567890',
        txHash: '0xabcdef',
        orderId: 'test-order-123',
        seller: '0x1111111111111111111111111111111111111111',
        buyer: '0x2222222222222222222222222222222222222222',
        blockNumber: '12345',
        gasUsed: '500000'
      }
    }
    
    mockAdminCreateDeal.mockResolvedValueOnce(mockResponse)
    
    render(<CreateDealModal {...defaultProps} />)
    
    // Fill in all required fields
    await user.type(screen.getByLabelText(/Seller Address/), '0x1111111111111111111111111111111111111111')
    await user.type(screen.getByLabelText(/Buyer Address/), '0x2222222222222222222222222222222222222222')
    await user.type(screen.getByLabelText(/Sell Token Address/), '0x3333333333333333333333333333333333333333')
    await user.type(screen.getByLabelText(/Sell Amount/), '1000000000000000000')
    await user.type(screen.getByLabelText(/Buy Token Address/), '0x4444444444444444444444444444444444444444')
    await user.type(screen.getByLabelText(/Buy Amount/), '2000000000000000000')
    
    // Submit the form
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    await user.click(submitButton)
    
    // Wait for submission
    await waitFor(() => {
      expect(mockAdminCreateDeal).toHaveBeenCalledWith({
        orderId: 'test-order-123',
        seller: '0x1111111111111111111111111111111111111111',
        buyer: '0x2222222222222222222222222222222222222222',
        sellToken: '0x3333333333333333333333333333333333333333',
        sellAmount: '1000000000000000000',
        buyToken: '0x4444444444444444444444444444444444444444',
        buyAmount: '2000000000000000000',
        stakingContract: '0x0000000000000000000000000000000000000000',
        stakingRequirement: '0',
        releaseDate: 0
      })
    })
    
    // Should call onSuccess
    expect(defaultProps.onSuccess).toHaveBeenCalledWith(
      '0x1234567890123456789012345678901234567890',
      '0xabcdef'
    )
  })

  it('handles vesting configuration', async () => {
    const user = userEvent.setup()
    
    const mockResponse = {
      success: true,
      message: 'Deal created successfully',
      data: {
        dealAddress: '0x1234567890123456789012345678901234567890',
        txHash: '0xabcdef',
        orderId: 'test-order-123',
        seller: '0x1111111111111111111111111111111111111111',
        buyer: '0x2222222222222222222222222222222222222222',
        blockNumber: '12345',
        gasUsed: '500000'
      }
    }
    
    mockAdminCreateDeal.mockResolvedValueOnce(mockResponse)
    
    render(<CreateDealModal {...defaultProps} />)
    
    // Fill in basic fields
    await user.type(screen.getByLabelText(/Seller Address/), '0x1111111111111111111111111111111111111111')
    await user.type(screen.getByLabelText(/Buyer Address/), '0x2222222222222222222222222222222222222222')
    await user.type(screen.getByLabelText(/Sell Token Address/), '0x3333333333333333333333333333333333333333')
    await user.type(screen.getByLabelText(/Sell Amount/), '1000000000000000000')
    await user.type(screen.getByLabelText(/Buy Token Address/), '0x4444444444444444444444444444444444444444')
    await user.type(screen.getByLabelText(/Buy Amount/), '2000000000000000000')
    
    // Enable vesting
    const vestingSwitch = screen.getByLabelText(/Enable Vesting Schedule/)
    await user.click(vestingSwitch)
    
    // Fill vesting fields
    await waitFor(() => {
      expect(screen.getByLabelText(/Total Vesting Amount/)).toBeInTheDocument()
    })
    
    await user.type(screen.getByLabelText(/Total Vesting Amount/), '1000000000000000000')
    await user.type(screen.getByLabelText(/Vesting Duration/), '31536000')
    await user.type(screen.getByLabelText(/Cliff Period/), '2592000')
    
    // Submit the form
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    await user.click(submitButton)
    
    // Wait for submission
    await waitFor(() => {
      expect(mockAdminCreateDeal).toHaveBeenCalledWith(
        expect.objectContaining({
          vesting: {
            totalAmount: '1000000000000000000',
            startDate: expect.any(Number),
            duration: 31536000,
            cliff: 2592000
          }
        })
      )
    })
  })

  it('handles staking requirements', async () => {
    const user = userEvent.setup()
    
    const mockResponse = {
      success: true,
      message: 'Deal created successfully',
      data: {
        dealAddress: '0x1234567890123456789012345678901234567890',
        txHash: '0xabcdef',
        orderId: 'test-order-123',
        seller: '0x1111111111111111111111111111111111111111',
        buyer: '0x2222222222222222222222222222222222222222',
        blockNumber: '12345',
        gasUsed: '500000'
      }
    }
    
    mockAdminCreateDeal.mockResolvedValueOnce(mockResponse)
    
    render(<CreateDealModal {...defaultProps} />)
    
    // Fill in basic fields
    await user.type(screen.getByLabelText(/Seller Address/), '0x1111111111111111111111111111111111111111')
    await user.type(screen.getByLabelText(/Buyer Address/), '0x2222222222222222222222222222222222222222')
    await user.type(screen.getByLabelText(/Sell Token Address/), '0x3333333333333333333333333333333333333333')
    await user.type(screen.getByLabelText(/Sell Amount/), '1000000000000000000')
    await user.type(screen.getByLabelText(/Buy Token Address/), '0x4444444444444444444444444444444444444444')
    await user.type(screen.getByLabelText(/Buy Amount/), '2000000000000000000')
    
    // Fill staking fields
    await user.type(screen.getByLabelText(/Staking Contract Address/), '0x5555555555555555555555555555555555555555')
    await user.type(screen.getByLabelText(/Minimum Staking Amount/), '100000000000000000000')
    
    // Submit the form
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    await user.click(submitButton)
    
    // Wait for submission
    await waitFor(() => {
      expect(mockAdminCreateDeal).toHaveBeenCalledWith(
        expect.objectContaining({
          stakingContract: '0x5555555555555555555555555555555555555555',
          stakingRequirement: '100000000000000000000'
        })
      )
    })
  })

  it('handles API errors gracefully', async () => {
    const user = userEvent.setup()
    
    const mockError = new Error('Network error')
    mockAdminCreateDeal.mockRejectedValueOnce(mockError)
    
    render(<CreateDealModal {...defaultProps} />)
    
    // Fill in required fields
    await user.type(screen.getByLabelText(/Seller Address/), '0x1111111111111111111111111111111111111111')
    await user.type(screen.getByLabelText(/Buyer Address/), '0x2222222222222222222222222222222222222222')
    await user.type(screen.getByLabelText(/Sell Token Address/), '0x3333333333333333333333333333333333333333')
    await user.type(screen.getByLabelText(/Sell Amount/), '1000000000000000000')
    await user.type(screen.getByLabelText(/Buy Token Address/), '0x4444444444444444444444444444444444444444')
    await user.type(screen.getByLabelText(/Buy Amount/), '2000000000000000000')
    
    // Submit the form
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    await user.click(submitButton)
    
    // Wait for error to be displayed
    await waitFor(() => {
      expect(screen.getByText(/Network error/)).toBeInTheDocument()
    })
    
    // Should not call onSuccess
    expect(defaultProps.onSuccess).not.toHaveBeenCalled()
  })

  it('shows success state after deal creation', async () => {
    const user = userEvent.setup()
    
    const mockResponse = {
      success: true,
      message: 'Deal created successfully',
      data: {
        dealAddress: '0x1234567890123456789012345678901234567890',
        txHash: '0xabcdef123456789',
        orderId: 'test-order-123',
        seller: '0x1111111111111111111111111111111111111111',
        buyer: '0x2222222222222222222222222222222222222222',
        blockNumber: '12345',
        gasUsed: '500000'
      }
    }
    
    mockAdminCreateDeal.mockResolvedValueOnce(mockResponse)
    
    render(<CreateDealModal {...defaultProps} />)
    
    // Fill and submit form
    await user.type(screen.getByLabelText(/Seller Address/), '0x1111111111111111111111111111111111111111')
    await user.type(screen.getByLabelText(/Buyer Address/), '0x2222222222222222222222222222222222222222')
    await user.type(screen.getByLabelText(/Sell Token Address/), '0x3333333333333333333333333333333333333333')
    await user.type(screen.getByLabelText(/Sell Amount/), '1000000000000000000')
    await user.type(screen.getByLabelText(/Buy Token Address/), '0x4444444444444444444444444444444444444444')
    await user.type(screen.getByLabelText(/Buy Amount/), '2000000000000000000')
    
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    await user.click(submitButton)
    
    // Wait for success state
    await waitFor(() => {
      expect(screen.getByText('Deal Created Successfully')).toBeInTheDocument()
    })
    
    // Should show transaction details
    expect(screen.getByText('0x1234567890123456789012345678901234567890')).toBeInTheDocument()
    expect(screen.getByText('0xabcdef123456789')).toBeInTheDocument()
    expect(screen.getByText('12345')).toBeInTheDocument()
    expect(screen.getByText('500000')).toBeInTheDocument()
  })

  it('closes modal when cancel is clicked', async () => {
    const user = userEvent.setup()
    render(<CreateDealModal {...defaultProps} />)
    
    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    await user.click(cancelButton)
    
    expect(defaultProps.onClose).toHaveBeenCalled()
  })

  it('resets form when modal is reopened', () => {
    const { rerender } = render(<CreateDealModal {...defaultProps} isOpen={false} />)
    
    // Reopen modal
    rerender(<CreateDealModal {...defaultProps} isOpen={true} />)
    
    // Form should be reset
    expect(screen.getByLabelText(/Order ID/)).toHaveValue('test-order-123')
    expect(screen.getByLabelText(/Seller Address/)).toHaveValue('')
  })

  it('formats timestamps correctly', async () => {
    const user = userEvent.setup()
    render(<CreateDealModal {...defaultProps} />)
    
    const releaseDateInput = screen.getByLabelText(/Release Date/)
    const timestamp = Math.floor(Date.now() / 1000) + 86400 // 24 hours from now
    
    await user.type(releaseDateInput, timestamp.toString())
    
    // Should show formatted date
    await waitFor(() => {
      expect(screen.getByText(/Release date:/)).toBeInTheDocument()
    })
  })

  it('formats duration correctly', async () => {
    const user = userEvent.setup()
    render(<CreateDealModal {...defaultProps} />)
    
    // Enable vesting
    const vestingSwitch = screen.getByLabelText(/Enable Vesting Schedule/)
    await user.click(vestingSwitch)
    
    await waitFor(() => {
      expect(screen.getByLabelText(/Vesting Duration/)).toBeInTheDocument()
    })
    
    const durationInput = screen.getByLabelText(/Vesting Duration/)
    await user.type(durationInput, '31536000') // 1 year in seconds
    
    // Should show formatted duration
    await waitFor(() => {
      expect(screen.getByText(/Duration: 365d/)).toBeInTheDocument()
    })
  })

  it('disables submit button when form is invalid', () => {
    render(<CreateDealModal {...defaultProps} orderId="" />)
    
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    expect(submitButton).toBeDisabled()
  })

  it('shows loading state during submission', async () => {
    const user = userEvent.setup()
    
    // Mock a slow response
    mockAdminCreateDeal.mockImplementation(() => 
      new Promise(resolve => setTimeout(resolve, 1000))
    )
    
    render(<CreateDealModal {...defaultProps} />)
    
    // Fill and submit form
    await user.type(screen.getByLabelText(/Seller Address/), '0x1111111111111111111111111111111111111111')
    await user.type(screen.getByLabelText(/Buyer Address/), '0x2222222222222222222222222222222222222222')
    await user.type(screen.getByLabelText(/Sell Token Address/), '0x3333333333333333333333333333333333333333')
    await user.type(screen.getByLabelText(/Sell Amount/), '1000000000000000000')
    await user.type(screen.getByLabelText(/Buy Token Address/), '0x4444444444444444444444444444444444444444')
    await user.type(screen.getByLabelText(/Buy Amount/), '2000000000000000000')
    
    const submitButton = screen.getByRole('button', { name: /create deal/i })
    await user.click(submitButton)
    
    // Should show loading state
    expect(screen.getByText(/Creating.../)).toBeInTheDocument()
    expect(submitButton).toBeDisabled()
  })
})