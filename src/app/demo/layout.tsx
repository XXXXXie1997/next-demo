export default function DemoLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="p-4">
            <h1 className="text-3xl text-white font-bold">DemoLayout</h1>
            {children}
        </div>
    )
}