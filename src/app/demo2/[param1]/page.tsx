
export default async function Demo2({params}: {params: {param1: string}}) {
    const {param1} = await params
    return (
        <div>
            <h1 className="text-3xl font-bold">{param1}</h1>
        </div>
    )
}