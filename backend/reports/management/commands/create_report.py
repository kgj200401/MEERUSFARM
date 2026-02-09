from django.core.management.base import BaseCommand, CommandError
from reports.services import generate_and_save_report

class Command(BaseCommand):
    help = 'Generates a new report for a specific farm based on the latest sensor data.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--farm-id',
            type=int,
            required=True,
            help='The ID of the farm for which to generate a report.',
        )

    def handle(self, *args, **options):
        farm_id = options['farm_id']
        
        self.stdout.write(self.style.SUCCESS(f'Starting report generation for farm ID: {farm_id}'))
        
        try:
            report = generate_and_save_report(farm_id)
            if report:
                self.stdout.write(self.style.SUCCESS(f'Successfully generated and saved report with ID: {report.id}'))
            else:
                self.stdout.write(self.style.WARNING(f'Report generation did not complete for farm ID: {farm_id}. Check logs for details.'))
        except Exception as e:
            raise CommandError(f'An error occurred during report generation for farm ID {farm_id}: {e}')
