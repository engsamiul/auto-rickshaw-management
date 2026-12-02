using AutoRickshawGarage.Api.Models;
using AutoRickshawGarage.Api.Security;
using Microsoft.EntityFrameworkCore;

namespace AutoRickshawGarage.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Driver> Drivers => Set<Driver>();
    public DbSet<DailyCollection> DailyCollections => Set<DailyCollection>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<AppUser> Users => Set<AppUser>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Vehicle>(e =>
        {
            e.HasIndex(v => v.RegistrationNumber).IsUnique();

            // Deleting a driver just unassigns their vehicles
            e.HasOne(v => v.Driver)
             .WithMany(d => d.Vehicles)
             .HasForeignKey(v => v.DriverId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Driver>(e =>
        {
            e.HasIndex(d => d.LicenseNumber).IsUnique();
        });

        modelBuilder.Entity<DailyCollection>(e =>
        {
            e.HasIndex(c => new { c.VehicleId, c.CollectionDate });

            // Restrict avoids SQL Server "multiple cascade paths" errors
            // and protects financial history from accidental deletion
            e.HasOne(c => c.Vehicle)
             .WithMany(v => v.DailyCollections)
             .HasForeignKey(c => c.VehicleId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(c => c.Driver)
             .WithMany(d => d.DailyCollections)
             .HasForeignKey(c => c.DriverId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Expense>(e =>
        {
            e.HasOne(x => x.Vehicle)
             .WithMany(v => v.Expenses)
             .HasForeignKey(x => x.VehicleId)
             .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<AppUser>(e =>
        {
            e.HasIndex(u => u.Username).IsUnique();
        });

        // Fixed salt keeps the seed deterministic, so migrations don't churn.
        var seedSalt = new byte[]
        {
            0x41, 0x52, 0x47, 0x2D, 0x53, 0x65, 0x65, 0x64,
            0x53, 0x61, 0x6C, 0x74, 0x2D, 0x30, 0x30, 0x31
        };

        modelBuilder.Entity<AppUser>().HasData(new AppUser
        {
            Id = 1,
            Username = "admin",
            FullName = "System Administrator",
            PasswordHash = PasswordHelper.Hash("Admin123!", seedSalt),
            Role = AppRoles.Admin,
            IsActive = true,
            CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc)
        });
    }
}