import type { NextAuthConfig } from "next-auth"

export const authConfig = {
    trustHost: true,
    pages: {
        signIn: '/admin/login',
    },
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user
            const isOnAdminPanel = nextUrl.pathname.startsWith('/admin')
            const isOnLoginPage = nextUrl.pathname.startsWith('/admin/login')

            if (isOnAdminPanel) {
                if (isOnLoginPage) {
                    if (isLoggedIn) {
                        const role = (auth.user as any)?.role
                        return Response.redirect(new URL(role === 'cashier' ? '/admin/cashier' : '/admin', nextUrl))
                    }
                    return true
                }
                
                if (isLoggedIn) {
                    const role = (auth.user as any)?.role
                    const path = nextUrl.pathname
                    
                    // Cashier restrictions
                    if (role === 'cashier') {
                        // Allow access to cashier page, inventory (but not restock validation), and API
                        if (path.startsWith('/admin/cashier') || (path.startsWith('/admin/inventory') && !path.startsWith('/admin/inventory/restock')) || path.startsWith('/api')) {
                            return true
                        }
                        // Redirect anything else to cashier
                        return Response.redirect(new URL('/admin/cashier', nextUrl))
                    }
                    
                    return true // Owner/Superadmin can access everything
                }
                return false // Redirect unauthenticated users to login page
            }
            return true
        },
        async jwt({ token, user }) {
            if (user) {
                token.role = user.role as string
                token.id = user.id as string
            }
            return token
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.role = token.role as string
                session.user.id = token.id as string
            }
            return session
        }
    },
    providers: [], // Configured in auth.ts
} satisfies NextAuthConfig
