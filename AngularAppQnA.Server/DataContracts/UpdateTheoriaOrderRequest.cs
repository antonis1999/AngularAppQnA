namespace AngularAppQnA.Server.DataContracts
{
    public class UpdateTheoriaOrderRequest
    {
        public int ThematologiaId { get; set; }

        public List<int> DetIds { get; set; } = new();
    }
}